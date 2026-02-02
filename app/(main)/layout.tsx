'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAppStore } from '../store';
import Navigation from '../components/Navigation';

export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isAuthenticated, onboardingComplete } = useAppStore();
  const router = useRouter();

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/auth');
    } else if (!onboardingComplete) {
      router.push('/onboarding');
    }
  }, [isAuthenticated, onboardingComplete, router]);

  if (!isAuthenticated || !onboardingComplete) {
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
