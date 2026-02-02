'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { X, MessageCircle, Heart } from 'lucide-react';
import type { Roommate } from '../types';

interface MatchModalProps {
  isOpen: boolean;
  onClose: () => void;
  roommate: Roommate | null;
  matchId?: string;
}

export default function MatchModal({ isOpen, onClose, roommate, matchId }: MatchModalProps) {
  const router = useRouter();
  
  if (!roommate) return null;

  const handleMessage = () => {
    onClose();
    router.push(`/chat/${matchId || 'new'}`);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          {/* Backdrop */}
          <motion.div
            className="absolute inset-0 bg-dark-950/80 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />

          {/* Modal Content */}
          <motion.div
            className="relative card card-elevated p-8 max-w-sm w-full text-center overflow-visible"
            initial={{ scale: 0.8, opacity: 0, y: 50 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.8, opacity: 0, y: 50 }}
            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
          >
            {/* Close Button */}
            <button
              onClick={onClose}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-dark-700 hover:bg-dark-600 flex items-center justify-center transition-colors"
            >
              <X size={18} className="text-slate-400" />
            </button>

            {/* Confetti Hearts */}
            <div className="absolute -top-4 left-1/2 -translate-x-1/2 flex gap-3">
              {[...Array(5)].map((_, i) => (
                <motion.div
                  key={i}
                  className="text-purple-400"
                  initial={{ y: 0, opacity: 1, rotate: 0 }}
                  animate={{ 
                    y: -80, 
                    opacity: 0, 
                    rotate: i % 2 === 0 ? 360 : -360,
                    x: (i - 2) * 20
                  }}
                  transition={{ duration: 1.5, delay: i * 0.1, ease: 'easeOut' }}
                >
                  <Heart size={20} fill="currentColor" />
                </motion.div>
              ))}
            </div>

            {/* Match Icon */}
            <motion.div
              className="w-20 h-20 mx-auto mb-4 rounded-full bg-gradient-to-br from-purple-500 to-purple-700 flex items-center justify-center shadow-lg glow-purple"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 500, delay: 0.2 }}
            >
              <Heart size={36} className="text-white" fill="white" />
            </motion.div>

            <motion.h2
              className="text-2xl font-bold text-slate-100 mb-2"
              style={{ fontFamily: 'var(--font-bricolage)' }}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
            >
              It's a Match! 🎉
            </motion.h2>

            <motion.p
              className="text-slate-400 mb-6"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4 }}
            >
              You and <span className="font-semibold text-slate-200">{roommate.name}</span> both liked each other!
            </motion.p>

            {/* Roommate Preview */}
            <motion.div
              className="flex items-center gap-3 p-3 bg-dark-700 rounded-xl mb-6 border border-dark-600"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
            >
              <img
                src={roommate.photos[0] || 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200'}
                alt={roommate.name}
                className="w-12 h-12 rounded-full object-cover"
              />
              <div className="text-left">
                <p className="font-semibold text-slate-100">{roommate.name}, {roommate.age}</p>
                <p className="text-sm text-slate-400">${roommate.budgetMin}-${roommate.budgetMax}/mo</p>
              </div>
            </motion.div>

            {/* Actions */}
            <motion.div
              className="flex gap-3"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
            >
              <button
                onClick={onClose}
                className="btn btn-secondary flex-1"
              >
                Keep Swiping
              </button>
              <button
                onClick={handleMessage}
                className="btn btn-primary flex-1"
              >
                <MessageCircle size={18} />
                Message
              </button>
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
