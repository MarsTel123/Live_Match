import NextAuth from "next-auth"
import Google from "next-auth/providers/google"
import Credentials from "next-auth/providers/credentials"
import { getAuthUserByEmail, getAuthUserById, createAuthUser } from "@/lib/supabase/auth-db"

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
    // Keep credentials provider for email/password login
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null
        }
        
        try {
          const email = credentials.email as string
          
          // Check if user exists in database
          let user = await getAuthUserByEmail(email)
          
          if (user) {
            // User exists, return their data
            // In production, you would verify password here
            return {
              id: user.id,
              email: user.email,
              name: user.name,
              image: user.photos?.[0] || null,
            }
          }
          
          // Create new user in database
          user = await createAuthUser({
            email,
            name: email.split('@')[0],
          })
          
          if (!user) {
            return null
          }
          
          return {
            id: user.id,
            email: user.email,
            name: user.name,
            image: null,
          }
        } catch (error) {
          console.error('Auth error:', error)
          return null
        }
      },
    }),
  ],
  callbacks: {
    async signIn({ user, account }) {
      // For OAuth providers (Google), create/update user in Supabase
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
            
            if (!existingUser) {
              console.error('Failed to create OAuth user')
              return false
            }
          }
          
          // Update user object with database ID
          user.id = existingUser.id
        } catch (error) {
          console.error('OAuth signIn error:', error)
          return false
        }
      }
      
      return true
    },
    async jwt({ token, user, account, trigger }) {
      if (user) {
        token.id = user.id
      }
      if (account) {
        token.provider = account.provider
      }
      
      // Fetch user data from database on sign in or session update
      if ((trigger === 'signIn' || trigger === 'update') && token.id) {
        try {
          const dbUser = await getAuthUserById(token.id as string)
          
          if (dbUser) {
            token.name = dbUser.name
            token.picture = dbUser.photos?.[0] || null
            token.onboardingComplete = dbUser.onboarding_complete ?? false
          }
        } catch (error) {
          console.error('Error refreshing user data:', error)
        }
      }
      
      return token
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string
        session.user.provider = token.provider as string
        session.user.onboardingComplete = token.onboardingComplete as boolean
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
    }
  }
}
