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
    if (session?.user?.userType && !userType) {
      setUserType(session.user.userType);
    }
  }, [session, completeOnboarding, setUserType, userType]);

  // Handle redirects based on session
  useEffect(() => {
    if (status === 'loading') return;
    if (status === 'unauthenticated') {
      router.push('/auth');
    }
  }, [status, router]);

  if (status === 'loading' || status === 'unauthenticated') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-dark-950">
        <div className="w-8 h-8 border-2 border-purple-500/30 border-t-purple-500 rounded-full animate-spin" />
      </div>
    );
  }

  const isLandlord = userType === 'landlord' || session?.user?.userType === 'landlord';

  return (
    <div className="min-h-screen pb-20 bg-gradient-dark pattern-grid">
      {children}
      {isLandlord ? <LandlordNavigation /> : <Navigation />}
    </div>
  );
}
