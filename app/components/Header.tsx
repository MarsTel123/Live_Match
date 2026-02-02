'use client';

import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { ArrowLeft, Filter, Bell } from 'lucide-react';

interface HeaderProps {
  title?: string;
  showBack?: boolean;
  showFilter?: boolean;
  showNotifications?: boolean;
  rightAction?: React.ReactNode;
}

export default function Header({ 
  title, 
  showBack = false, 
  showFilter = false,
  showNotifications = false,
  rightAction 
}: HeaderProps) {
  const router = useRouter();

  return (
    <header className="sticky top-0 left-0 right-0 glass z-40">
      <div className="flex items-center justify-between h-14 px-4 max-w-lg mx-auto">
        {/* Left Section */}
        <div className="flex items-center gap-2 min-w-[60px]">
          {showBack && (
            <motion.button
              onClick={() => window.history.back()}
              className="w-9 h-9 rounded-full hover:bg-dark-700 flex items-center justify-center transition-colors"
              whileTap={{ scale: 0.95 }}
            >
              <ArrowLeft size={20} className="text-slate-200" />
            </motion.button>
          )}
        </div>

        {/* Center - Logo or Title */}
        <div className="flex-1 flex justify-center">
          {title ? (
            <h1 className="text-lg font-bold text-slate-100" style={{ fontFamily: 'var(--font-bricolage)' }}>
              {title}
            </h1>
          ) : (
            <button onClick={() => router.push('/')} className="flex items-center gap-2">
              <span className="text-2xl">🏠</span>
              <span 
                className="text-xl font-bold text-gradient"
                style={{ fontFamily: 'var(--font-bricolage)' }}
              >
                LiveMatch
              </span>
            </button>
          )}
        </div>

        {/* Right Section */}
        <div className="flex items-center gap-2 min-w-[60px] justify-end">
          {showNotifications && (
            <motion.button
              className="w-9 h-9 rounded-full hover:bg-dark-700 flex items-center justify-center transition-colors relative"
              whileTap={{ scale: 0.95 }}
            >
              <Bell size={20} className="text-slate-200" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-purple-500 rounded-full" />
            </motion.button>
          )}
          {showFilter && (
            <motion.button
              onClick={() => router.push('/preferences')}
              className="w-9 h-9 rounded-full hover:bg-dark-700 flex items-center justify-center transition-colors"
              whileTap={{ scale: 0.95 }}
            >
              <Filter size={20} className="text-slate-200" />
            </motion.button>
          )}
          {rightAction}
        </div>
      </div>
    </header>
  );
}
