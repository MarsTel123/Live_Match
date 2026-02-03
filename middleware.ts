import { auth } from "@/auth"
import { NextResponse } from "next/server"

// Routes that require authentication
const protectedRoutes = [
  '/swipe',
  '/saved',
  '/matches',
  '/chat',
  '/profile',
  '/preferences',
]

// Routes that should redirect to app if already authenticated
const authRoutes = ['/auth']

export default auth((req) => {
  const { nextUrl } = req
  const isLoggedIn = !!req.auth
  const onboardingComplete = req.auth?.user?.onboardingComplete ?? false

  const isProtectedRoute = protectedRoutes.some(route => 
    nextUrl.pathname.startsWith(route)
  )
  const isAuthRoute = authRoutes.some(route => 
    nextUrl.pathname.startsWith(route)
  )

  // Redirect to login if trying to access protected route while not logged in
  if (isProtectedRoute && !isLoggedIn) {
    return NextResponse.redirect(new URL('/auth', nextUrl))
  }

  // Redirect logged-in users away from auth pages
  if (isAuthRoute && isLoggedIn) {
    // If onboarding is complete, go to main app; otherwise, go to onboarding
    const destination = onboardingComplete ? '/swipe/houses' : '/onboarding'
    return NextResponse.redirect(new URL(destination, nextUrl))
  }

  return NextResponse.next()
})

export const config = {
  matcher: [
    // Skip Next.js internals and all static files
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    // Always run for API routes
    '/(api|trpc)(.*)',
  ],
}
