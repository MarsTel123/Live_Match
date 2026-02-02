'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAppStore } from '../../../store';
import Header from '../../../components/Header';
import SwipeCard from '../../../components/SwipeCard';
import EmptyState from '../../../components/EmptyState';
import MatchModal from '../../../components/MatchModal';
import { Users, RefreshCw } from 'lucide-react';
import type { Roommate } from '../../../types';

// Demo roommates - in real app, these would come from an API
const DEMO_ROOMMATES: Roommate[] = [
  {
    id: 'r1',
    name: 'Alex',
    age: 28,
    bio: 'Software engineer who loves cooking and hiking on weekends. Looking for a chill roommate who respects quiet hours but enjoys occasional game nights.',
    photos: [
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=800',
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=800',
    ],
    budgetMin: 1500,
    budgetMax: 2500,
    preferredNeighborhoods: ['SOMA', 'Mission District', 'Downtown'],
    moveInDate: '2026-03-01',
    lifestyle: {
      cleanliness: 'clean',
      sleepSchedule: 'night_owl',
      guests: 'sometimes',
      pets: 'love_pets',
      smoking: 'non_smoker',
      workFromHome: 'sometimes',
      noiseLevel: 'moderate',
    },
    occupation: 'Software Engineer',
    createdAt: '2026-01-15',
  },
  {
    id: 'r2',
    name: 'Jordan',
    age: 25,
    bio: 'Grad student at UCSF. Early riser, love yoga and morning runs. Looking for a quiet, clean space to focus on studies but also enjoy good conversations.',
    photos: [
      'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=800',
    ],
    budgetMin: 1200,
    budgetMax: 1800,
    preferredNeighborhoods: ['Inner Sunset', 'Nob Hill', 'Pacific Heights'],
    moveInDate: '2026-02-15',
    lifestyle: {
      cleanliness: 'very_clean',
      sleepSchedule: 'early_bird',
      guests: 'rarely',
      pets: 'no_pets',
      smoking: 'non_smoker',
      workFromHome: 'always',
      noiseLevel: 'quiet',
    },
    occupation: 'Graduate Student',
    createdAt: '2026-01-18',
  },
  {
    id: 'r3',
    name: 'Sam',
    age: 31,
    bio: 'Marketing manager, work-life balance enthusiast. Have a small dog named Biscuit. Looking for a pet-friendly roommate who appreciates both social time and personal space.',
    photos: [
      'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=800',
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=800',
    ],
    budgetMin: 1800,
    budgetMax: 2800,
    preferredNeighborhoods: ['Marina', 'Cow Hollow', 'Pacific Heights'],
    moveInDate: '2026-04-01',
    lifestyle: {
      cleanliness: 'clean',
      sleepSchedule: 'flexible',
      guests: 'sometimes',
      pets: 'have_pets',
      smoking: 'non_smoker',
      workFromHome: 'sometimes',
      noiseLevel: 'moderate',
    },
    occupation: 'Marketing Manager',
    createdAt: '2026-01-20',
  },
  {
    id: 'r4',
    name: 'Taylor',
    age: 26,
    bio: 'Chef at a local restaurant. Irregular hours but always clean up after cooking (obviously!). Love sharing food and trying new recipes with housemates.',
    photos: [
      'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=800',
    ],
    budgetMin: 1400,
    budgetMax: 2200,
    preferredNeighborhoods: ['Mission District', 'Castro', 'Hayes Valley'],
    moveInDate: '2026-03-15',
    lifestyle: {
      cleanliness: 'very_clean',
      sleepSchedule: 'night_owl',
      guests: 'often',
      pets: 'love_pets',
      smoking: 'non_smoker',
      workFromHome: 'never',
      noiseLevel: 'lively',
    },
    occupation: 'Chef',
    createdAt: '2026-01-22',
  },
  {
    id: 'r5',
    name: 'Riley',
    age: 29,
    bio: 'Remote product designer, digital nomad settling down in SF. Looking for creative, open-minded housemates. I do virtual coworking sessions if you want to join!',
    photos: [
      'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=800',
      'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=800',
    ],
    budgetMin: 2000,
    budgetMax: 3000,
    preferredNeighborhoods: ['SOMA', 'Mission Bay', 'Dogpatch'],
    moveInDate: '2026-02-28',
    lifestyle: {
      cleanliness: 'moderate',
      sleepSchedule: 'flexible',
      guests: 'sometimes',
      pets: 'love_pets',
      smoking: 'non_smoker',
      workFromHome: 'always',
      noiseLevel: 'moderate',
    },
    occupation: 'Product Designer',
    createdAt: '2026-01-25',
  },
];

export default function SwipeRoommatesPage() {
  const { 
    roommates, 
    setRoommates, 
    likeRoommate, 
    passRoommate, 
    getUnseenRoommates,
    matches 
  } = useAppStore();
  
  const [currentIndex, setCurrentIndex] = useState(0);
  const [unseenRoommates, setUnseenRoommates] = useState<Roommate[]>([]);
  const [matchModal, setMatchModal] = useState<{
    isOpen: boolean;
    roommate: Roommate | null;
    matchId?: string;
  }>({ isOpen: false, roommate: null });

  // Load demo roommates on mount
  useEffect(() => {
    if (roommates.length === 0) {
      setRoommates(DEMO_ROOMMATES);
    }
  }, [roommates.length, setRoommates]);

  // Update unseen roommates when roommates or swipes change
  useEffect(() => {
    setUnseenRoommates(getUnseenRoommates());
    setCurrentIndex(0);
  }, [roommates, getUnseenRoommates]);

  const currentRoommate = unseenRoommates[currentIndex];

  const handleSwipe = useCallback((direction: 'left' | 'right') => {
    if (!currentRoommate) return;

    if (direction === 'right') {
      const isMatch = likeRoommate(currentRoommate.id);
      
      // Check if we got a match
      if (isMatch) {
        // Find the match that was just created
        setTimeout(() => {
          const newMatch = matches.find(m => m.usersIds.includes(currentRoommate.id));
          setMatchModal({
            isOpen: true,
            roommate: currentRoommate,
            matchId: newMatch?.id,
          });
        }, 100);
      }
    } else {
      passRoommate(currentRoommate.id);
    }

    // Move to next card
    setTimeout(() => {
      setUnseenRoommates(prev => prev.filter(r => r.id !== currentRoommate.id));
    }, 300);
  }, [currentRoommate, likeRoommate, passRoommate, matches]);

  const resetSwipes = () => {
    setUnseenRoommates([...DEMO_ROOMMATES]);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header showFilter showNotifications />

      <main className="flex-1 flex flex-col items-center justify-center px-4 py-6">
        {unseenRoommates.length > 0 ? (
          <>
            {/* Card Stack */}
            <div className="relative w-full max-w-[380px] aspect-[3/4.5] mb-24">
              <AnimatePresence>
                {/* Show next card behind current */}
                {unseenRoommates[currentIndex + 1] && (
                  <motion.div
                    className="absolute inset-0"
                    initial={{ scale: 0.95, opacity: 0.5 }}
                    animate={{ scale: 0.95, opacity: 0.7 }}
                    style={{ transform: 'translateY(8px)' }}
                  >
                    <div className="card w-full h-full bg-dark-700" />
                  </motion.div>
                )}
                
                {/* Current Card */}
                {currentRoommate && (
                  <SwipeCard
                    key={currentRoommate.id}
                    item={currentRoommate}
                    type="roommate"
                    onSwipe={handleSwipe}
                  />
                )}
              </AnimatePresence>
            </div>

            {/* Remaining Count */}
            <motion.p
              className="text-slate-500 text-sm"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              {unseenRoommates.length} potential {unseenRoommates.length === 1 ? 'roommate' : 'roommates'} left
            </motion.p>
          </>
        ) : (
          <EmptyState
            icon={<Users size={40} />}
            title="No more roommates"
            description="You've seen all potential roommates. Check your matches or come back later for new profiles."
            action={{
              label: 'Reset & Browse Again',
              onClick: resetSwipes,
            }}
          />
        )}
      </main>

      {/* Match Modal */}
      <MatchModal
        isOpen={matchModal.isOpen}
        onClose={() => setMatchModal({ isOpen: false, roommate: null })}
        roommate={matchModal.roommate}
        matchId={matchModal.matchId}
      />
    </div>
  );
}
