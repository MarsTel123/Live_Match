'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAppStore } from '../../../store';
import Header from '../../../components/Header';
import SwipeCard from '../../../components/SwipeCard';
import EmptyState from '../../../components/EmptyState';
import { Home, RefreshCw, Sparkles } from 'lucide-react';
import type { House } from '../../../types';

// Demo houses - in real app, these would come from an API
const DEMO_HOUSES: House[] = [
  {
    id: 'h1',
    photos: [
      'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=800',
      'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800',
      'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=800',
    ],
    rent: 2400,
    deposit: 2400,
    neighborhood: 'Downtown',
    city: 'San Francisco',
    beds: 2,
    baths: 1,
    sqft: 950,
    availableDate: '2026-03-01',
    features: ['Parking', 'Pet friendly', 'In-unit laundry', 'Dishwasher', 'Balcony'],
    description: 'Beautiful 2BR apartment in the heart of downtown with stunning city views.',
    listerId: 'lister1',
    listerName: 'John Property Management',
    listerEmail: 'john@properties.com',
    petFriendly: true,
    parking: true,
    laundry: 'in_unit',
    furnished: false,
    utilities: 'partial',
    createdAt: '2026-01-15',
  },
  {
    id: 'h2',
    photos: [
      'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800',
      'https://images.unsplash.com/photo-1560185007-cde436f6a4d0?w=800',
    ],
    rent: 1800,
    neighborhood: 'Mission District',
    city: 'San Francisco',
    beds: 1,
    baths: 1,
    sqft: 650,
    availableDate: '2026-02-15',
    features: ['Near transit', 'Hardwood floors', 'Natural light', 'Quiet neighborhood'],
    description: 'Cozy 1BR in vibrant Mission District. Walking distance to great restaurants and bars.',
    listerId: 'lister2',
    listerName: 'Maria Rentals',
    petFriendly: false,
    parking: false,
    laundry: 'in_building',
    furnished: false,
    utilities: 'not_included',
    createdAt: '2026-01-20',
  },
  {
    id: 'h3',
    photos: [
      'https://images.unsplash.com/photo-1493809842364-78817add7ffb?w=800',
      'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=800',
      'https://images.unsplash.com/photo-1556909212-d5b604d0c90d?w=800',
    ],
    rent: 3200,
    neighborhood: 'Pacific Heights',
    city: 'San Francisco',
    beds: 3,
    baths: 2,
    sqft: 1400,
    availableDate: '2026-04-01',
    features: ['Parking', 'Pet friendly', 'In-unit laundry', 'Gym access', 'Furnished', 'View'],
    description: 'Spacious furnished 3BR with bay views. Perfect for families or roommates.',
    listerId: 'lister3',
    petFriendly: true,
    parking: true,
    laundry: 'in_unit',
    furnished: true,
    utilities: 'included',
    createdAt: '2026-01-25',
  },
  {
    id: 'h4',
    photos: [
      'https://images.unsplash.com/photo-1560185007-c5ca9d2c014d?w=800',
      'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=800',
    ],
    rent: 2100,
    neighborhood: 'SOMA',
    city: 'San Francisco',
    beds: 1,
    baths: 1,
    sqft: 750,
    availableDate: '2026-02-28',
    features: ['Near transit', 'Gym access', 'Rooftop deck', 'Concierge'],
    description: 'Modern 1BR in new SOMA high-rise. Great amenities and easy commute.',
    listerId: 'lister4',
    petFriendly: false,
    parking: true,
    laundry: 'in_building',
    furnished: false,
    utilities: 'partial',
    createdAt: '2026-01-28',
  },
  {
    id: 'h5',
    photos: [
      'https://images.unsplash.com/photo-1484154218962-a197022b5858?w=800',
    ],
    rent: 2800,
    neighborhood: 'Nob Hill',
    city: 'San Francisco',
    beds: 2,
    baths: 2,
    sqft: 1100,
    availableDate: '2026-03-15',
    features: ['Parking', 'Pet friendly', 'Doorman', 'Renovated kitchen'],
    description: 'Elegant 2BR with updated finishes in prestigious Nob Hill location.',
    listerId: 'lister5',
    petFriendly: true,
    parking: true,
    laundry: 'in_building',
    furnished: false,
    utilities: 'not_included',
    createdAt: '2026-01-30',
  },
];

export default function SwipeHousesPage() {
  const { 
    houses, 
    setHouses, 
    currentUser, 
    saveHome, 
    passHouse, 
    getUnseenHouses 
  } = useAppStore();
  
  const [currentIndex, setCurrentIndex] = useState(0);
  const [unseenHouses, setUnseenHouses] = useState<House[]>([]);

  // Load demo houses on mount
  useEffect(() => {
    if (houses.length === 0) {
      setHouses(DEMO_HOUSES);
    }
  }, [houses.length, setHouses]);

  // Update unseen houses when houses or swipes change
  useEffect(() => {
    setUnseenHouses(getUnseenHouses());
    setCurrentIndex(0);
  }, [houses, getUnseenHouses]);

  const currentHouse = unseenHouses[currentIndex];

  const handleSwipe = useCallback((direction: 'left' | 'right') => {
    if (!currentHouse) return;

    if (direction === 'right') {
      saveHome(currentHouse.id);
    } else {
      passHouse(currentHouse.id);
    }

    // Move to next card
    setTimeout(() => {
      setUnseenHouses(prev => prev.filter(h => h.id !== currentHouse.id));
    }, 300);
  }, [currentHouse, saveHome, passHouse]);

  const getMatchReasons = (house: House): string[] => {
    const reasons: string[] = [];
    const prefs = currentUser?.preferences;
    
    if (!prefs) return reasons;

    if (house.rent >= prefs.budgetMin && house.rent <= prefs.budgetMax) {
      reasons.push('Within budget');
    }
    if (house.petFriendly && prefs.mustHaves.some(m => m.toLowerCase().includes('pet'))) {
      reasons.push('Allows pets');
    }
    if (house.parking && prefs.mustHaves.some(m => m.toLowerCase().includes('parking'))) {
      reasons.push('Has parking');
    }
    if (house.laundry === 'in_unit' && prefs.mustHaves.some(m => m.toLowerCase().includes('laundry'))) {
      reasons.push('In-unit laundry');
    }
    if (prefs.preferredNeighborhoods.length === 0 || 
        prefs.preferredNeighborhoods.some(n => 
          house.neighborhood.toLowerCase().includes(n.toLowerCase())
        )) {
      reasons.push('Great location');
    }

    return reasons.slice(0, 3);
  };

  const resetSwipes = () => {
    // Reset passed houses for demo purposes
    setUnseenHouses([...DEMO_HOUSES]);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header showFilter showNotifications />

      <main className="flex-1 flex flex-col items-center justify-center px-4 py-6">
        {unseenHouses.length > 0 ? (
          <>
            {/* Card Stack */}
            <div className="relative w-full max-w-[380px] aspect-[3/4.5] mb-24">
              <AnimatePresence>
                {/* Show next card behind current */}
                {unseenHouses[currentIndex + 1] && (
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
                {currentHouse && (
                  <SwipeCard
                    key={currentHouse.id}
                    item={currentHouse}
                    type="house"
                    onSwipe={handleSwipe}
                    matchReasons={getMatchReasons(currentHouse)}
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
              {unseenHouses.length} {unseenHouses.length === 1 ? 'home' : 'homes'} left
            </motion.p>
          </>
        ) : (
          <EmptyState
            icon={<Home size={40} />}
            title="No more homes"
            description="You've seen all available homes. Check your saved list or come back later for new listings."
            action={{
              label: 'Reset & Browse Again',
              onClick: resetSwipes,
            }}
          />
        )}
      </main>
    </div>
  );
}
