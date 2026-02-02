'use client';

import { motion } from 'framer-motion';
import { useRouter, useSearchParams } from 'next/navigation';
import { AlertCircle, ArrowLeft, RefreshCw } from 'lucide-react';
import { Suspense } from 'react';

function AuthErrorContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const error = searchParams.get('error');

  const getErrorMessage = (error: string | null) => {
    switch (error) {
      case 'Configuration':
        return 'There is a problem with the server configuration. Please contact support.';
      case 'AccessDenied':
        return 'Access denied. You do not have permission to sign in.';
      case 'Verification':
        return 'The verification link has expired or has already been used.';
      case 'OAuthSignin':
      case 'OAuthCallback':
      case 'OAuthCreateAccount':
      case 'OAuthAccountNotLinked':
        return 'There was a problem signing in with your provider. Please try again or use a different method.';
      case 'Callback':
        return 'There was an error during authentication. Please try again.';
      case 'CredentialsSignin':
        return 'Invalid credentials. Please check your email and password.';
      default:
        return 'An unexpected error occurred. Please try again.';
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 py-8 bg-gradient-radial pattern-grid relative">
      {/* Background glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-rose-600/10 rounded-full blur-[100px] pointer-events-none" />
      
      <motion.div
        className="w-full max-w-md relative z-10"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        {/* Error Icon */}
        <div className="flex justify-center mb-6">
          <div className="w-16 h-16 rounded-full bg-rose-500/20 flex items-center justify-center">
            <AlertCircle className="w-8 h-8 text-rose-400" />
          </div>
        </div>

        {/* Error Message */}
        <h1 
          className="text-2xl font-bold text-slate-100 text-center mb-2"
          style={{ fontFamily: 'var(--font-bricolage)' }}
        >
          Authentication Error
        </h1>
        <p className="text-slate-400 text-center mb-8">
          {getErrorMessage(error)}
        </p>

        {/* Actions */}
        <div className="space-y-3">
          <button
            onClick={() => router.push('/auth')}
            className="btn btn-primary w-full py-3.5"
          >
            <RefreshCw size={18} />
            Try Again
          </button>
          
          <button
            onClick={() => router.push('/')}
            className="btn btn-secondary w-full py-3.5"
          >
            <ArrowLeft size={18} />
            Back to Home
          </button>
        </div>

        {/* Help text */}
        <p className="text-center text-sm text-slate-500 mt-6">
          If this problem persists, please contact our support team.
        </p>
      </motion.div>
    </div>
  );
}

export default function AuthErrorPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-dark-950">
        <div className="w-8 h-8 border-2 border-purple-500/30 border-t-purple-500 rounded-full animate-spin" />
      </div>
    }>
      <AuthErrorContent />
    </Suspense>
  );
}
