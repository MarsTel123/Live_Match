import { auth } from "@/auth"
import { NextResponse } from "next/server"

// Routes that require authentication
const protectedRoutes = [
  '/browse',
  '/applicants',
  '/properties',
  '/matches',
  '/messages',
  '/chat',
  '/profile',
  '/preferences',
  '/contracts',
  // Legacy routes (redirect to new ones)
  '/swipe',
  '/saved',
]

// Routes that should redirect to app if already authenticated
const authRoutes = ['/auth']

export default auth((req) => {
  const { nextUrl } = req
  const isLoggedIn = !!req.auth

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

  // Redirect logged-in users away from auth pages to main app
  if (isAuthRoute && isLoggedIn) {
    const userType = req.auth?.user?.userType
    const redirectUrl = userType === 'landlord' ? '/applicants' : '/browse'
    return NextResponse.redirect(new URL(redirectUrl, nextUrl))
  }

  // Redirect legacy routes to new ones
  if (nextUrl.pathname.startsWith('/swipe/houses') || nextUrl.pathname.startsWith('/swipe')) {
    return NextResponse.redirect(new URL('/browse', nextUrl))
  }
  if (nextUrl.pathname.startsWith('/saved')) {
    return NextResponse.redirect(new URL('/browse', nextUrl))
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
