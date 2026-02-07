'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { useAppStore } from '../store';
import Navigation from '../components/Navigation';
import LandlordNavigation from '../components/LandlordNavigation';

export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { data: session, status } = useSession();
  const { completeOnboarding, userType, setUserType } = useAppStore();
  const router = useRouter();

  // Sync Zustand with session when session loads
  useEffect(() => {
    if (session?.user?.onboardingComplete) {
      completeOnboarding();
    }
    // Sync userType from session to Zustand so it persists to localStorage.
    // Only overwrite if Zustand doesn't already have a value, to avoid
    // clobbering a freshly-set value from onboarding with a stale session.
    if (session?.user?.userType && !userType) {
      setUserType(session.user.userType);
    }
  }, [session, completeOnboarding, setUserType, userType]);

  // Handle redirects based on session (not Zustand)
  useEffect(() => {
    if (status === 'loading') return; // Wait for session to load
    
    if (status === 'unauthenticated') {
      router.push('/auth');
    }
    // No longer redirect to onboarding - users can skip it
  }, [status, router]);

  // Show loading while session is loading
  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-dark-950">
        <div className="w-8 h-8 border-2 border-purple-500/30 border-t-purple-500 rounded-full animate-spin" />
      </div>
    );
  }

  if (status === 'unauthenticated') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-dark-950">
        <div className="w-8 h-8 border-2 border-purple-500/30 border-t-purple-500 rounded-full animate-spin" />
      </div>
    );
  }

  // Determine landlord status from EITHER Zustand or session.
  // - After fresh onboarding: Zustand has 'landlord' immediately, session may lag
  // - After login (returning user): session has 'landlord' from DB, Zustand may be null
  // - After page refresh: both should agree (Zustand from localStorage, session from JWT)
  const isLandlord = userType === 'landlord' || session?.user?.userType === 'landlord';

  return (
    <div className="min-h-screen pb-20 bg-gradient-dark pattern-grid">
      {children}
      {isLandlord ? <LandlordNavigation /> : <Navigation />}
    </div>
  );
}
