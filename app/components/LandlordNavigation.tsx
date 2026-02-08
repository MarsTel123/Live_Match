'use client';

import { useState, useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { UserSearch, Building2, MessageCircle, FileText, Heart, User } from 'lucide-react';

const navItems = [
  { href: '/applicants', icon: UserSearch, label: 'Applicants' },
  { href: '/properties', icon: Building2, label: 'Properties' },
  { href: '/messages', icon: MessageCircle, label: 'Messages', showBadge: true },
  { href: '/contracts', icon: FileText, label: 'Contracts' },
  { href: '/matches', icon: Heart, label: 'Matches' },
  { href: '/profile', icon: User, label: 'Profile' },
];

export default function LandlordNavigation() {
  const pathname = usePathname();
  const router = useRouter();
  const [unreadCount, setUnreadCount] = useState(0);

  // Fetch unread message count
  useEffect(() => {
    async function fetchUnread() {
      try {
        const res = await fetch('/api/conversations');
        if (!res.ok) return;
        const data = await res.json();
        const total = (data.conversations || []).reduce(
          (sum: number, c: { unreadCount: number }) => sum + (c.unreadCount || 0),
          0
        );
        setUnreadCount(total);
      } catch {
        // Silently ignore
      }
    }
    fetchUnread();

    // Poll every 30 seconds for new messages
    const interval = setInterval(fetchUnread, 30000);
    return () => clearInterval(interval);
  }, []);

  return (
    <nav className="fixed bottom-0 left-0 right-0 glass safe-bottom z-50">
      <div className="flex items-center justify-around max-w-lg mx-auto px-2 py-2">
        {navItems.map((item) => {
          const isActive = pathname.startsWith(item.href) ||
            (item.href === '/messages' && pathname.startsWith('/chat'));
          return (
            <button
              key={item.href}
              onClick={() => router.push(item.href)}
              className={`relative flex flex-col items-center gap-1 px-2.5 py-2 rounded-xl transition-colors ${
                isActive ? 'text-purple-400' : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              {isActive && (
                <motion.div
                  layoutId="landlordNavIndicator"
                  className="absolute inset-0 bg-purple-600/20 rounded-xl border border-purple-500/30"
                  initial={false}
                  transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                />
              )}
              <div className="relative">
                <item.icon size={20} className="relative z-10" />
                {item.showBadge && unreadCount > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-[16px] bg-purple-500 rounded-full flex items-center justify-center text-[9px] font-bold text-white px-0.5 z-20">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </div>
              <span className="text-[10px] font-medium relative z-10">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
