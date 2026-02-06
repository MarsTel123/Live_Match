import NextAuth from "next-auth"
import Google from "next-auth/providers/google"
import Credentials from "next-auth/providers/credentials"
import { getAuthUserByEmail, getAuthUserById, createAuthUser, verifyUserPassword } from "@/lib/supabase/auth-db"

// Helper to generate a UUID-like ID for fallback
function generateFallbackId(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
    const r = Math.random() * 16 | 0
    const v = c === 'x' ? r : (r & 0x3 | 0x8)
    return v.toString(16)
  })
}

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
    // Credentials provider for email/password login and signup
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
        name: { label: "Name", type: "text" },
        phone: { label: "Phone", type: "tel" },
        mode: { label: "Mode", type: "text" }, // 'login' or 'signup'
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null
        }

        const email = credentials.email as string
        const password = credentials.password as string
        const mode = (credentials.mode as string) || 'login'
        const providedName = (credentials.name as string) || email.split('@')[0]
        const providedPhone = (credentials.phone as string) || ''

        try {
          // Check if user exists in database
          const existingUser = await getAuthUserByEmail(email)

          if (mode === 'login') {
            // LOGIN MODE: User must exist and password must match
            if (!existingUser) {
              console.error('Login failed: User not found')
              return null
            }

            // Verify password
            const passwordValid = await verifyUserPassword(email, password)
            if (!passwordValid) {
              console.error('Login failed: Invalid password')
              return null
            }

            // Password valid, return user data
            return {
              id: existingUser.id,
              email: existingUser.email,
              name: existingUser.name,
              image: existingUser.photos?.[0] || null,
            }
          } else {
            // SIGNUP MODE: Create user if doesn't exist
            if (existingUser) {
              // User already exists - verify password to sign them in
              const passwordValid = await verifyUserPassword(email, password)
              if (!passwordValid) {
                console.error('Signup failed: User exists but password is wrong')
                return null
              }

              return {
                id: existingUser.id,
                email: existingUser.email,
                name: existingUser.name,
                image: existingUser.photos?.[0] || null,
              }
            }

            // Create new user in database with hashed password
            const newUser = await createAuthUser({
              email,
              name: providedName,
              password, // Will be hashed in createAuthUser
              phone: providedPhone,
            })

            if (newUser) {
              return {
                id: newUser.id,
                email: newUser.email,
                name: newUser.name,
                image: null,
              }
            }

            console.error('Signup failed: Could not create user')
            return null
          }
        } catch (error) {
          console.error('Database error during credentials auth:', error)
          return null
        }
      },
    }),
  ],
  callbacks: {
    async signIn({ user, account }) {
      // For OAuth providers (Google), try to create/update user in Supabase
      // But don't block sign-in if database is unavailable
      if (account?.provider === 'google' && user.email) {
        try {
          // Check if user exists
          let existingUser = await getAuthUserByEmail(user.email)

          if (!existingUser) {
            // Create new user
            existingUser = await createAuthUser({
              email: user.email,
              name: user.name || user.email.split('@')[0],
              photos: user.image ? [user.image] : [],
            })
          }

          if (existingUser) {
            // Update user object with database ID
            user.id = existingUser.id
          } else {
            // Database operation failed, use a generated ID
            // User can be synced later
            console.warn('Could not create user in database, using fallback ID')
            user.id = generateFallbackId()
          }
        } catch (error) {
          console.error('OAuth signIn database error:', error)
          // Don't block sign-in, use fallback ID
          user.id = generateFallbackId()
        }
      }

      // Always allow sign-in
      return true
    },
    async jwt({ token, user, account, trigger }) {
      if (user) {
        token.id = user.id
        token.email = user.email
      }
      if (account) {
        token.provider = account.provider
      }

      // Fetch user data from database on sign in, session update, or if token is missing DB-backed fields
      const shouldFetchFromDb =
        trigger === 'signIn' ||
        trigger === 'update' ||
        token.onboardingComplete === undefined ||
        (token.onboardingComplete === true && token.userType === undefined)

      if (shouldFetchFromDb) {
        try {
          // First try to find user by ID
          let dbUser = token.id ? await getAuthUserById(token.id as string) : null

          // If not found by ID, try by email (handles fallback ID case)
          if (!dbUser && token.email) {
            dbUser = await getAuthUserByEmail(token.email as string)

            // If found by email, update the token ID to match database
            if (dbUser) {
              token.id = dbUser.id
            }
          }

          if (dbUser) {
            token.name = dbUser.name
            token.picture = dbUser.photos?.[0] || null
            token.onboardingComplete = dbUser.onboarding_complete ?? false
            // Support both snake_case (PostgREST) and camelCase from DB
            const ut = dbUser.user_type ?? (dbUser as { userType?: 'landlord' | 'tenant' }).userType
            token.userType = ut ?? null
          } else {
            // User not found in DB at all
            token.onboardingComplete = token.onboardingComplete ?? false
            token.userType = token.userType ?? null
          }
        } catch (error) {
          console.error('Error refreshing user data:', error)
// On error, keep existing value or default to false
        token.onboardingComplete = token.onboardingComplete ?? false
        token.userType = token.userType ?? null
        }
      }

      return token
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string
        session.user.provider = token.provider as string
        session.user.onboardingComplete = token.onboardingComplete as boolean
        session.user.userType = (token.userType as 'landlord' | 'tenant' | null) ?? null
      }
      return session
    },
  },
  pages: {
    signIn: '/auth',
    error: '/auth/error',
  },
  session: {
    strategy: "jwt",
  },
})

// Extend the session type
declare module "next-auth" {
  interface Session {
    user: {
      id: string
      name?: string | null
      email?: string | null
      image?: string | null
      provider?: string
      onboardingComplete?: boolean
      userType?: 'landlord' | 'tenant' | null
    }
  }
}
