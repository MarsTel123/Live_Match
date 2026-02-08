'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useParams, useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { useRealtimeMessages } from '@/lib/hooks/use-realtime-messages';
import type { Message } from '@/lib/hooks/use-realtime-messages';
import ReportModal from '../../../components/ReportModal';
import {
  Send, MoreVertical, Flag, Ban,
  ArrowLeft, Info, Building2, MapPin,
} from 'lucide-react';

interface OtherUser {
  id: string;
  name: string;
  photos: string[];
  userType: string;
}

interface HouseInfo {
  id: string;
  formattedAddress: string;
  rent: number;
  photo: string | null;
}

interface MatchDetails {
  id: string;
  stage: string;
  otherUser: OtherUser | null;
  house: HouseInfo | null;
}

export default function ChatPage() {
  const params = useParams();
  const router = useRouter();
  const { data: session } = useSession();
  const matchId = params.matchId as string;
  const currentUserId = session?.user?.id;

  const [matchDetails, setMatchDetails] = useState<MatchDetails | null>(null);
  const [matchLoading, setMatchLoading] = useState(true);
  const [newMessage, setNewMessage] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [reportModal, setReportModal] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Use realtime messages hook (interest match)
  const {
    messages: chatMessages,
    isLoading: messagesLoading,
    sendMessage: sendRealtimeMessage,
  } = useRealtimeMessages({
    interestMatchId: matchId,
  });

  // Fetch match details (other user info, house info)
  useEffect(() => {
    async function fetchMatchDetails() {
      try {
        setMatchLoading(true);
        // Use the conversations API to find this specific conversation
        const res = await fetch('/api/conversations');
        if (!res.ok) throw new Error('Failed to fetch conversations');
        const data = await res.json();
        const conversation = data.conversations?.find(
          (c: { id: string }) => c.id === matchId
        );
        if (conversation) {
          setMatchDetails({
            id: conversation.id,
            stage: conversation.stage,
            otherUser: conversation.otherUser,
            house: conversation.house,
          });
        }
      } catch (err) {
        console.error('Error fetching match details:', err);
      } finally {
        setMatchLoading(false);
      }
    }

    if (matchId) {
      fetchMatchDetails();
    }
  }, [matchId]);

  // Scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages.length]);

  const handleSend = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    const content = newMessage.trim();
    setNewMessage('');
    await sendRealtimeMessage(content);
    inputRef.current?.focus();
  }, [newMessage, sendRealtimeMessage]);

  const handleBlock = useCallback(async () => {
    if (!matchDetails?.otherUser?.id) return;
    try {
      await fetch('/api/block', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ blockedId: matchDetails.otherUser.id }),
      });
    } catch {
      // Block request may fail if API doesn't exist yet, navigate anyway
    }
    router.push('/messages');
  }, [matchDetails, router]);

  const formatMessageTime = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) return 'Today';
    if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
    return date.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
  };

  // Group messages by date
  const groupedMessages = chatMessages.reduce((groups, message) => {
    const dateKey = new Date(message.created_at).toDateString();
    if (!groups[dateKey]) groups[dateKey] = [];
    groups[dateKey].push(message);
    return groups;
  }, {} as Record<string, Message[]>);

  const otherUser = matchDetails?.otherUser;
  const house = matchDetails?.house;

  // Loading state
  if (matchLoading || messagesLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-dark-950">
        <motion.div
          className="w-10 h-10 border-2 border-purple-400/30 border-t-purple-400 rounded-full"
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
        />
      </div>
    );
  }

  // Not found state
  if (!matchDetails || !otherUser) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-dark-950">
        <p className="text-slate-400">Chat not found</p>
        <button onClick={() => router.push('/messages')} className="btn btn-primary mt-4">
          Back to Messages
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-dark-900">
      {/* Custom Header */}
      <header className="sticky top-0 glass z-40">
        <div className="flex items-center h-14 px-2">
          <button
            onClick={() => router.push('/messages')}
            className="w-10 h-10 rounded-full hover:bg-dark-700 flex items-center justify-center transition-colors"
          >
            <ArrowLeft size={20} className="text-slate-200" />
          </button>

          <button
            onClick={() => setShowInfo(!showInfo)}
            className="flex-1 flex items-center gap-3 px-2"
          >
            {otherUser.photos?.[0] ? (
              <img
                src={otherUser.photos[0]}
                alt={otherUser.name}
                className="w-10 h-10 rounded-full object-cover"
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-purple-600/20 border border-purple-500/30 flex items-center justify-center">
                <span className="text-lg font-semibold text-purple-400">
                  {otherUser.name?.charAt(0)?.toUpperCase() || '?'}
                </span>
              </div>
            )}
            <div className="text-left">
              <p className="font-semibold text-slate-100">{otherUser.name}</p>
              {house && (
                <p className="text-xs text-slate-500 truncate max-w-[200px]">
                  {house.formattedAddress}
                </p>
              )}
            </div>
          </button>

          <button
            onClick={() => setShowInfo(!showInfo)}
            className="w-10 h-10 rounded-full hover:bg-dark-700 flex items-center justify-center transition-colors"
          >
            <Info size={20} className="text-slate-200" />
          </button>

          <div className="relative">
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="w-10 h-10 rounded-full hover:bg-dark-700 flex items-center justify-center transition-colors"
            >
              <MoreVertical size={20} className="text-slate-200" />
            </button>

            <AnimatePresence>
              {menuOpen && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: -10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: -10 }}
                  className="absolute right-0 top-full mt-1 bg-dark-700 rounded-xl shadow-lg border border-dark-600 overflow-hidden z-10 w-40"
                >
                  <button
                    onClick={() => { setMenuOpen(false); setReportModal(true); }}
                    className="w-full flex items-center gap-2 px-4 py-3 text-sm text-slate-300 hover:bg-dark-600 transition-colors"
                  >
                    <Flag size={16} />
                    Report
                  </button>
                  <button
                    onClick={() => { setMenuOpen(false); handleBlock(); }}
                    className="w-full flex items-center gap-2 px-4 py-3 text-sm text-rose hover:bg-rose/10 transition-colors"
                  >
                    <Ban size={16} />
                    Block
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Property Info Panel */}
        <AnimatePresence>
          {showInfo && house && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden border-t border-dark-600"
            >
              <div className="p-4 bg-dark-800">
                <div className="flex items-start gap-3">
                  {house.photo && (
                    <img
                      src={house.photo}
                      alt="Property"
                      className="w-16 h-16 rounded-lg object-cover shrink-0"
                    />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <Building2 size={14} className="text-purple-400 shrink-0" />
                      <p className="text-sm text-slate-200 font-medium truncate">
                        ${house.rent?.toLocaleString()}/mo
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin size={14} className="text-slate-500 shrink-0" />
                      <p className="text-xs text-slate-400 truncate">
                        {house.formattedAddress}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Messages */}
      <main className="flex-1 overflow-y-auto px-4 py-4 pb-32">
        {chatMessages.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-purple-600/20 flex items-center justify-center border border-purple-500/30">
              <span className="text-3xl">👋</span>
            </div>
            <h3 className="font-semibold text-slate-100 mb-2">Say hello!</h3>
            <p className="text-slate-400 text-sm max-w-xs mx-auto">
              Start a conversation with {otherUser.name} about{' '}
              {house ? `the property at ${house.formattedAddress}` : 'the listing'}.
            </p>
          </div>
        ) : (
          Object.entries(groupedMessages).map(([dateKey, dateMessages]) => (
            <div key={dateKey}>
              <div className="flex items-center justify-center my-4">
                <span className="text-xs text-slate-500 bg-dark-700 px-3 py-1 rounded-full">
                  {formatDate(dateMessages[0].created_at)}
                </span>
              </div>
              {dateMessages.map((message) => {
                const isOwn = message.sender_id === currentUserId;
                return (
                  <motion.div
                    key={message.id}
                    className={`flex mb-3 ${isOwn ? 'justify-end' : 'justify-start'}`}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                  >
                    <div
                      className={`max-w-[75%] px-4 py-2.5 rounded-2xl ${
                        isOwn
                          ? 'bg-purple-600 text-white rounded-br-md'
                          : 'bg-dark-700 text-slate-100 rounded-bl-md border border-dark-600'
                      }`}
                    >
                      <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                      <p className={`text-xs mt-1 ${isOwn ? 'text-white/70' : 'text-slate-500'}`}>
                        {formatMessageTime(message.created_at)}
                      </p>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </main>

      {/* Message Input */}
      <div className="fixed bottom-0 left-0 right-0 bg-dark-800 border-t border-dark-600 p-4 safe-bottom">
        <form onSubmit={handleSend} className="flex gap-2 max-w-lg mx-auto">
          <input
            ref={inputRef}
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Type a message..."
            className="input flex-1"
          />
          <motion.button
            type="submit"
            disabled={!newMessage.trim()}
            className="w-12 h-12 rounded-full bg-purple-600 text-white flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
            whileTap={{ scale: 0.95 }}
          >
            <Send size={20} />
          </motion.button>
        </form>
      </div>

      {/* Report Modal */}
      {otherUser && (
        <ReportModal
          isOpen={reportModal}
          onClose={() => setReportModal(false)}
          reportedId={otherUser.id}
          reportedType="user"
          reportedName={otherUser.name}
          onSubmit={(reason, details) => {
            console.log('Report submitted:', { reason, details });
          }}
          onBlock={handleBlock}
        />
      )}
    </div>
  );
}
