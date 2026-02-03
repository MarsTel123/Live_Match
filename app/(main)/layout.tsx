'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { useAppStore } from '../store';
import Navigation from '../components/Navigation';

export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { data: session, status } = useSession();
  const { completeOnboarding } = useAppStore();
  const router = useRouter();

  // Sync Zustand with session when session loads
  useEffect(() => {
    if (session?.user?.onboardingComplete) {
      completeOnboarding();
    }
  }, [session, completeOnboarding]);

  // Handle redirects based on session (not Zustand)
  useEffect(() => {
    if (status === 'loading') return; // Wait for session to load
    
    if (status === 'unauthenticated') {
      router.push('/auth');
    } else if (session && !session.user?.onboardingComplete) {
      router.push('/onboarding');
    }
  }, [status, session, router]);

  // Show loading while session is loading or user needs redirect
  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-dark-950">
        <div className="w-8 h-8 border-2 border-purple-500/30 border-t-purple-500 rounded-full animate-spin" />
      </div>
    );
  }

  if (status === 'unauthenticated' || !session?.user?.onboardingComplete) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-dark-950">
        <div className="w-8 h-8 border-2 border-purple-500/30 border-t-purple-500 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-20 bg-gradient-dark pattern-grid">
      {children}
      <Navigation />
    </div>
  );
}
