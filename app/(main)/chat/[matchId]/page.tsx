'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useParams, useRouter } from 'next/navigation';
import { useAppStore } from '../../../store';
import Header from '../../../components/Header';
import ReportModal from '../../../components/ReportModal';
import { 
  Send, MoreVertical, Flag, Ban, Home, 
  ArrowLeft, Info, DollarSign, MapPin, Calendar 
} from 'lucide-react';
import type { Roommate, House } from '../../../types';

export default function ChatPage() {
  const params = useParams();
  const router = useRouter();
  const matchId = params.matchId as string;
  
  const { 
    matches, 
    roommates, 
    messages, 
    currentUser, 
    sendMessage, 
    markMessagesRead,
    blockUser,
    getSavedHousesList 
  } = useAppStore();
  
  const [newMessage, setNewMessage] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [reportModal, setReportModal] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Find match and roommate
  const match = matches.find(m => m.id === matchId);
  const roommateId = match?.usersIds.find(id => id !== currentUser?.id);
  const roommate = roommates.find(r => r.id === roommateId);
  
  // Get messages for this match
  const chatMessages = messages
    .filter(m => m.matchId === matchId)
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

  // Get saved homes to share
  const savedHomes: House[] = getSavedHousesList();

  // Mark messages as read on mount
  useEffect(() => {
    if (matchId) {
      markMessagesRead(matchId);
    }
  }, [matchId, markMessagesRead, chatMessages.length]);

  // Scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages.length]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim()) return;
    
    sendMessage(matchId, newMessage.trim());
    setNewMessage('');
    inputRef.current?.focus();
  };

  const handleBlock = () => {
    if (roommateId) {
      blockUser(roommateId);
      router.push('/matches');
    }
  };

  const shareHome = (homeId: string) => {
    const home = savedHomes.find(h => h.id === homeId);
    if (home) {
      sendMessage(matchId, `🏠 Check out this place: ${home.city} - $${home.rent}/mo`);
    }
  };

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
    const dateKey = new Date(message.createdAt).toDateString();
    if (!groups[dateKey]) groups[dateKey] = [];
    groups[dateKey].push(message);
    return groups;
  }, {} as Record<string, typeof chatMessages>);

  if (!match || !roommate) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-dark-950">
        <p className="text-slate-400">Chat not found</p>
        <button onClick={() => router.push('/matches')} className="btn btn-primary mt-4">
          Back to Matches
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
            onClick={() => router.back()}
            className="w-10 h-10 rounded-full hover:bg-dark-700 flex items-center justify-center transition-colors"
          >
            <ArrowLeft size={20} className="text-slate-200" />
          </button>

          <button 
            onClick={() => router.push(`/roommate/${roommate.id}`)}
            className="flex-1 flex items-center gap-3 px-2"
          >
            <img
              src={roommate.photos[0] || 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100'}
              alt={roommate.name}
              className="w-10 h-10 rounded-full object-cover"
            />
            <div className="text-left">
              <p className="font-semibold text-slate-100">{roommate.name}</p>
              <p className="text-xs text-slate-500">
                ${roommate.budgetMin}-${roommate.budgetMax}/mo
              </p>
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
                    onClick={handleBlock}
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

        {/* Roommate Info Panel */}
        <AnimatePresence>
          {showInfo && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden border-t border-dark-600"
            >
              <div className="p-4 bg-dark-800">
                <p className="text-sm text-slate-300 mb-3">{roommate.bio}</p>
                <div className="flex flex-wrap gap-2 mb-3">
                  <span className="tag text-xs">
                    <DollarSign size={12} />
                    ${roommate.budgetMin}-${roommate.budgetMax}
                  </span>
                  <span className="tag text-xs">
                    <Calendar size={12} />
                    Move: {new Date(roommate.moveInDate).toLocaleDateString('en-US', { month: 'short' })}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1">
                  <span className="tag tag-purple text-xs">
                    {roommate.lifestyle.cleanliness === 'very_clean' ? '✨ Very Clean' : '🧹 Clean'}
                  </span>
                  <span className="tag text-xs">
                    {roommate.lifestyle.sleepSchedule === 'early_bird' ? '🌅 Early Bird' : '🦉 Night Owl'}
                  </span>
                  <span className="tag text-xs">
                    {roommate.lifestyle.pets === 'have_pets' ? '🐾 Has Pets' : roommate.lifestyle.pets === 'love_pets' ? '🐕 Pet Lover' : '🚫 No Pets'}
                  </span>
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
              You matched with {roommate.name}. Start a conversation to see if you'd be great roommates!
            </p>
          </div>
        ) : (
          Object.entries(groupedMessages).map(([dateKey, dateMessages]) => (
            <div key={dateKey}>
              <div className="flex items-center justify-center my-4">
                <span className="text-xs text-slate-500 bg-dark-700 px-3 py-1 rounded-full">
                  {formatDate(dateMessages[0].createdAt)}
                </span>
              </div>
              {dateMessages.map((message) => {
                const isOwn = message.senderId === currentUser?.id;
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
                        {formatMessageTime(message.createdAt)}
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

      {/* Share Homes Button */}
      {savedHomes.length > 0 && (
        <div className="fixed bottom-24 left-4 right-4 max-w-lg mx-auto">
          <AnimatePresence>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide"
            >
              {savedHomes.slice(0, 3).map((home) => (
                <button
                  key={home.id}
                  onClick={() => shareHome(home.id)}
                  className="flex-shrink-0 flex items-center gap-2 px-3 py-2 bg-dark-700 rounded-full shadow-md border border-dark-600 text-sm hover:bg-dark-600 transition-colors"
                >
                  <Home size={14} className="text-purple-400" />
                  <span className="text-slate-200">${home.rent}/mo</span>
                </button>
              ))}
            </motion.div>
          </AnimatePresence>
        </div>
      )}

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
      <ReportModal
        isOpen={reportModal}
        onClose={() => setReportModal(false)}
        reportedId={roommate.id}
        reportedType="user"
        reportedName={roommate.name}
        onSubmit={(reason, details) => {
          console.log('Report submitted:', { reason, details });
        }}
        onBlock={handleBlock}
      />
    </div>
  );
}
