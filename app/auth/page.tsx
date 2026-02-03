'use client';

import { useState, Suspense } from 'react';
import { motion } from 'framer-motion';
import { useRouter, useSearchParams } from 'next/navigation';
import { signIn } from 'next-auth/react';
import { useAppStore, generateId } from '../store';
import { Mail, Phone, ArrowRight, ArrowLeft, Eye, EyeOff } from 'lucide-react';

function AuthContent() {
  const searchParams = useSearchParams();
  const initialMode = searchParams.get('mode') === 'login' ? 'login' : 'signup';
  
  const [mode, setMode] = useState<'signup' | 'login'>(initialMode);
  const [authMethod, setAuthMethod] = useState<'email' | 'phone'>('email');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');

  const router = useRouter();
  const { setUser, onboardingComplete } = useAppStore();

  const handleGoogleSignIn = async () => {
    setGoogleLoading(true);
    setError('');
    try {
      const result = await signIn('google', {
        callbackUrl: onboardingComplete ? '/swipe/houses' : '/onboarding',
        redirect: false,
      });
      
      if (result?.error) {
        setError('Failed to sign in with Google. Please try again.');
        setGoogleLoading(false);
      } else if (result?.url) {
        // Redirect on success
        router.push(result.url);
      }
    } catch {
      setError('An error occurred. Please try again.');
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    // Basic validation
    if (authMethod === 'email' && !email.includes('@')) {
      setError('Please enter a valid email address');
      setLoading(false);
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      setLoading(false);
      return;
    }

    if (mode === 'signup' && !name.trim()) {
      setError('Please enter your name');
      setLoading(false);
      return;
    }

    try {
      // Sign in with credentials
      const result = await signIn('credentials', {
        email: authMethod === 'email' ? email : phone,
        password,
        redirect: false,
      });

      if (result?.error) {
        setError('Invalid credentials. Please try again.');
        setLoading(false);
        return;
      }

      // Create user for local state (in real app, this would come from DB)
      const newUser = {
        id: generateId(),
        email: authMethod === 'email' ? email : '',
        phone: authMethod === 'phone' ? phone : undefined,
        name: mode === 'signup' ? name : 'User',
        photos: [],
        preferences: {
          lookingFor: 'both' as const,
          budgetMin: 1000,
          budgetMax: 3000,
          locationRadius: 10,
          moveInDate: new Date().toISOString(),
          mustHaves: [],
          niceToHaves: [],
          preferredNeighborhoods: [],
        },
        createdAt: new Date().toISOString(),
      };

      setUser(newUser);
      setLoading(false);

      // Navigate to onboarding or main app
      if (onboardingComplete) {
        router.push('/swipe/houses');
      } else {
        router.push('/onboarding');
      }
    } catch {
      setError('An error occurred. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col px-6 py-8 bg-gradient-radial pattern-grid relative">
      {/* Background glow */}
      <div className="absolute top-20 left-1/2 -translate-x-1/2 w-[500px] h-[500px] bg-purple-600/10 rounded-full blur-[100px] pointer-events-none" />
      
      {/* Back Button */}
      <button 
        onClick={() => router.push('/')} 
        className="w-10 h-10 rounded-full hover:bg-dark-700 flex items-center justify-center transition-colors mb-4 relative z-10"
      >
        <ArrowLeft size={20} className="text-slate-200" />
      </button>

      {/* Header */}
      <motion.div
        className="mb-8 relative z-10"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1 
          className="text-3xl font-bold text-slate-100 mb-2"
          style={{ fontFamily: 'var(--font-bricolage)' }}
        >
          {mode === 'signup' ? 'Create Account' : 'Welcome Back'}
        </h1>
        <p className="text-slate-400">
          {mode === 'signup' 
            ? 'Start finding your perfect home or roommate' 
            : 'Sign in to continue your search'}
        </p>
      </motion.div>

      {/* Google Sign In */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="relative z-10"
      >
        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={googleLoading}
          className="w-full flex items-center justify-center gap-3 py-3.5 px-4 bg-white hover:bg-gray-50 text-gray-800 font-medium rounded-xl transition-all disabled:opacity-70 shadow-lg shadow-black/5"
        >
          {googleLoading ? (
            <motion.span
              className="w-5 h-5 border-2 border-gray-300 border-t-gray-800 rounded-full"
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
            />
          ) : (
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
          )}
          {googleLoading ? 'Signing in...' : 'Continue with Google'}
        </button>
      </motion.div>

      {/* Divider */}
      <motion.div 
        className="flex items-center gap-4 my-6 relative z-10"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.1 }}
      >
        <div className="flex-1 h-px bg-dark-600" />
        <span className="text-sm text-slate-500">or continue with</span>
        <div className="flex-1 h-px bg-dark-600" />
      </motion.div>

      {/* Auth Method Toggle */}
      <motion.div
        className="flex bg-dark-800 rounded-xl p-1 mb-6 border border-dark-600 relative z-10"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
      >
        <button
          type="button"
          onClick={() => setAuthMethod('email')}
          className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg font-medium transition-all ${
            authMethod === 'email' 
              ? 'bg-dark-700 text-slate-100 shadow-sm' 
              : 'text-slate-500 hover:text-slate-300'
          }`}
        >
          <Mail size={18} />
          Email
        </button>
        <button
          type="button"
          onClick={() => setAuthMethod('phone')}
          className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg font-medium transition-all ${
            authMethod === 'phone' 
              ? 'bg-dark-700 text-slate-100 shadow-sm' 
              : 'text-slate-500 hover:text-slate-300'
          }`}
        >
          <Phone size={18} />
          Phone
        </button>
      </motion.div>

      {/* Form */}
      <motion.form
        onSubmit={handleSubmit}
        className="flex-1 flex flex-col relative z-10"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
      >
        <div className="space-y-4 flex-1">
          {mode === 'signup' && (
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Your Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your name"
                className="input"
                required
              />
            </div>
          )}

          {authMethod === 'email' ? (
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="input"
                required
              />
            </div>
          ) : (
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Phone Number
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="(555) 555-5555"
                className="input"
                required
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="input pr-12"
                required
                minLength={6}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors"
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
            {mode === 'signup' && (
              <p className="text-xs text-slate-500 mt-1">At least 6 characters</p>
            )}
          </div>

          {error && (
            <motion.p
              className="text-rose text-sm"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
            >
              {error}
            </motion.p>
          )}
        </div>

        {/* Submit Button */}
        <div className="mt-8">
          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary w-full py-4 disabled:opacity-70"
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <motion.span
                  className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full"
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                />
                {mode === 'signup' ? 'Creating account...' : 'Signing in...'}
              </span>
            ) : (
              <>
                {mode === 'signup' ? 'Create Account' : 'Sign In'}
                <ArrowRight size={18} />
              </>
            )}
          </button>

          {/* Toggle Mode */}
          <p className="text-center text-slate-400 mt-4">
            {mode === 'signup' ? 'Already have an account?' : "Don't have an account?"}{' '}
            <button
              type="button"
              onClick={() => setMode(mode === 'signup' ? 'login' : 'signup')}
              className="text-purple-400 font-medium hover:text-purple-300"
            >
              {mode === 'signup' ? 'Sign In' : 'Sign Up'}
            </button>
          </p>
        </div>
      </motion.form>
    </div>
  );
}

export default function AuthPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-dark-950">
        <div className="w-8 h-8 border-2 border-purple-500/30 border-t-purple-500 rounded-full animate-spin" />
      </div>
    }>
      <AuthContent />
    </Suspense>
  );
}
