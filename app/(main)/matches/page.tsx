'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useAppStore } from '../../store';
import Header from '../../components/Header';
import EmptyState from '../../components/EmptyState';
import ReportModal from '../../components/ReportModal';
import { 
  MessageCircle, Users, MoreVertical, 
  Flag, Ban, Heart
} from 'lucide-react';
import type { Roommate } from '../../types';

export default function MatchesPage() {
  const router = useRouter();
  const { 
    matches, 
    roommates, 
    messages, 
    currentUser, 
    blockUser 
  } = useAppStore();
  
  const [menuOpen, setMenuOpen] = useState<string | null>(null);
  const [reportModal, setReportModal] = useState<{
    isOpen: boolean;
    roommate: Roommate | null;
  }>({ isOpen: false, roommate: null });

  // Get matched roommates with match info
  const matchedRoommates = matches.map(match => {
    const roommateId = match.usersIds.find(id => id !== currentUser?.id);
    const roommate = roommates.find(r => r.id === roommateId);
    const lastMessage = messages
      .filter(m => m.matchId === match.id)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
    const unreadCount = messages.filter(
      m => m.matchId === match.id && !m.read && m.senderId !== currentUser?.id
    ).length;
    
    return roommate ? {
      ...roommate,
      matchId: match.id,
      matchedAt: match.createdAt,
      lastMessage,
      unreadCount,
    } : null;
  }).filter(Boolean) as (Roommate & { 
    matchId: string; 
    matchedAt: string; 
    lastMessage?: typeof messages[0];
    unreadCount: number;
  })[];

  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const handleReport = (roommate: Roommate) => {
    setMenuOpen(null);
    setReportModal({ isOpen: true, roommate });
  };

  const handleBlock = (roommateId: string) => {
    setMenuOpen(null);
    blockUser(roommateId);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header title="Matches" showNotifications />

      <main className="flex-1 px-4 py-6">
        {matchedRoommates.length > 0 ? (
          <div className="space-y-2">
            {/* New Matches Section */}
            {matchedRoommates.filter(r => !r.lastMessage).length > 0 && (
              <div className="mb-6">
                <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <Heart size={14} className="text-purple-400" />
                  New Matches
                </h2>
                <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
                  {matchedRoommates
                    .filter(r => !r.lastMessage)
                    .map((roommate) => (
                      <button
                        key={roommate.id}
                        onClick={() => router.push(`/chat/${roommate.matchId}`)}
                        className="flex-shrink-0"
                      >
                        <motion.div
                          className="flex flex-col items-center gap-2"
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                        >
                          <div className="w-16 h-16 rounded-full ring-2 ring-purple-500 ring-offset-2 ring-offset-dark-900 overflow-hidden">
                            <img
                              src={roommate.photos[0] || 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200'}
                              alt={roommate.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <span className="text-xs font-medium text-slate-200 truncate max-w-[64px]">
                            {roommate.name}
                          </span>
                        </motion.div>
                      </button>
                    ))}
                </div>
              </div>
            )}

            {/* Messages Section */}
            {matchedRoommates.filter(r => r.lastMessage).length > 0 && (
              <div>
                <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <MessageCircle size={14} />
                  Messages
                </h2>
                <div className="space-y-1">
                  {matchedRoommates
                    .filter(r => r.lastMessage)
                    .sort((a, b) => 
                      new Date(b.lastMessage!.createdAt).getTime() - 
                      new Date(a.lastMessage!.createdAt).getTime()
                    )
                    .map((roommate) => (
                      <motion.div
                        key={roommate.id}
                        className="relative"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                      >
                        <button
                          onClick={() => router.push(`/chat/${roommate.matchId}`)}
                          className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-dark-800 transition-colors text-left"
                        >
                          <div className="relative">
                            <img
                              src={roommate.photos[0] || 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200'}
                              alt={roommate.name}
                              className="w-14 h-14 rounded-full object-cover"
                            />
                            {roommate.unreadCount > 0 && (
                              <span className="absolute -top-1 -right-1 w-5 h-5 bg-purple-500 text-white text-xs rounded-full flex items-center justify-center font-medium">
                                {roommate.unreadCount}
                              </span>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between">
                              <p className={`font-semibold text-slate-100 ${roommate.unreadCount > 0 ? '' : ''}`}>
                                {roommate.name}
                              </p>
                              <span className="text-xs text-slate-500">
                                {formatTime(roommate.lastMessage!.createdAt)}
                              </span>
                            </div>
                            <p className={`text-sm truncate ${
                              roommate.unreadCount > 0 
                                ? 'text-slate-200 font-medium' 
                                : 'text-slate-400'
                            }`}>
                              {roommate.lastMessage!.senderId === currentUser?.id ? 'You: ' : ''}
                              {roommate.lastMessage!.content}
                            </p>
                          </div>
                        </button>

                        {/* More Options Menu */}
                        <div className="absolute right-2 top-1/2 -translate-y-1/2">
                          <button
                            onClick={(e) => {
                              e.preventDefault();
                              setMenuOpen(menuOpen === roommate.id ? null : roommate.id);
                            }}
                            className="p-2 hover:bg-dark-700 rounded-lg transition-colors"
                          >
                            <MoreVertical size={18} className="text-slate-500" />
                          </button>

                          <AnimatePresence>
                            {menuOpen === roommate.id && (
                              <motion.div
                                initial={{ opacity: 0, scale: 0.95, y: -10 }}
                                animate={{ opacity: 1, scale: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.95, y: -10 }}
                                className="absolute right-0 top-full mt-1 bg-dark-700 rounded-xl shadow-lg border border-dark-600 overflow-hidden z-10 w-40"
                              >
                                <button
                                  onClick={() => handleReport(roommate)}
                                  className="w-full flex items-center gap-2 px-4 py-3 text-sm text-slate-300 hover:bg-dark-600 transition-colors"
                                >
                                  <Flag size={16} />
                                  Report
                                </button>
                                <button
                                  onClick={() => handleBlock(roommate.id)}
                                  className="w-full flex items-center gap-2 px-4 py-3 text-sm text-rose hover:bg-rose/10 transition-colors"
                                >
                                  <Ban size={16} />
                                  Block
                                </button>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      </motion.div>
                    ))}
                </div>
              </div>
            )}

            {/* All new matches, no messages yet */}
            {matchedRoommates.every(r => !r.lastMessage) && (
              <div className="text-center py-8">
                <p className="text-slate-400">
                  Start a conversation with your matches!
                </p>
              </div>
            )}
          </div>
        ) : (
          <EmptyState
            icon={<Users size={40} />}
            title="No matches yet"
            description="When you and another person both swipe right, you'll match and can start chatting here."
            action={{
              label: 'Find Roommates',
              href: '/swipe/roommates',
            }}
          />
        )}
      </main>

      {/* Report Modal */}
      <ReportModal
        isOpen={reportModal.isOpen}
        onClose={() => setReportModal({ isOpen: false, roommate: null })}
        reportedId={reportModal.roommate?.id || ''}
        reportedType="user"
        reportedName={reportModal.roommate?.name || ''}
        onSubmit={(reason, details) => {
          console.log('Report submitted:', { reason, details });
          // In real app, send to backend
        }}
        onBlock={() => {
          if (reportModal.roommate) {
            blockUser(reportModal.roommate.id);
          }
        }}
      />
    </div>
  );
}
