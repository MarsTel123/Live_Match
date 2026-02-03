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
    // Card Display
    formattedAddress: '123 Market St, San Francisco, CA 94102',
    city: 'San Francisco',
    state: 'CA',
    zipCode: '94102',
    latitude: 37.7879,
    longitude: -122.4074,
    propertyType: 'apartment',
    bedrooms: 2,
    bathrooms: 1,
    squareFootage: 950,
    rent: 2400,
    features: {
      pool: false,
      garage: true,
      garageSpaces: 1,
      coolingType: 'central',
      heatingType: 'central',
      petFriendly: true,
      parking: true,
      laundry: 'in_unit',
    },
    // Nice-to-have
    yearBuilt: 2018,
    lotSize: undefined,
    subdivision: 'Downtown',
    // Listing metadata
    availableDate: '2026-03-01',
    deposit: 2400,
    description: 'Beautiful 2BR apartment in the heart of downtown with stunning city views.',
    listerId: 'lister1',
    listerName: 'John Property Management',
    listerEmail: 'john@properties.com',
    utilities: 'partial',
    createdAt: '2026-01-15',
  },
  {
    id: 'h2',
    photos: [
      'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800',
      'https://images.unsplash.com/photo-1560185007-cde436f6a4d0?w=800',
    ],
    formattedAddress: '456 Valencia St, San Francisco, CA 94110',
    city: 'San Francisco',
    state: 'CA',
    zipCode: '94110',
    latitude: 37.7599,
    longitude: -122.4211,
    propertyType: 'studio',
    bedrooms: 1,
    bathrooms: 1,
    squareFootage: 650,
    rent: 1800,
    features: {
      pool: false,
      garage: false,
      coolingType: 'window',
      heatingType: 'radiator',
      petFriendly: false,
      laundry: 'in_building',
    },
    yearBuilt: 1965,
    subdivision: 'Mission District',
    availableDate: '2026-02-15',
    description: 'Cozy 1BR in vibrant Mission District. Walking distance to great restaurants and bars.',
    listerId: 'lister2',
    listerName: 'Maria Rentals',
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
    formattedAddress: '789 Pacific Ave, San Francisco, CA 94115',
    city: 'San Francisco',
    state: 'CA',
    zipCode: '94115',
    latitude: 37.7925,
    longitude: -122.4382,
    propertyType: 'condo',
    bedrooms: 3,
    bathrooms: 2,
    squareFootage: 1400,
    rent: 3200,
    features: {
      pool: true,
      garage: true,
      garageSpaces: 2,
      coolingType: 'central',
      heatingType: 'central',
      petFriendly: true,
      parking: true,
      laundry: 'in_unit',
      furnished: true,
    },
    yearBuilt: 2020,
    lotSize: 2500,
    subdivision: 'Pacific Heights',
    hoa: { fee: 450, frequency: 'monthly' },
    availableDate: '2026-04-01',
    description: 'Spacious furnished 3BR with bay views. Perfect for families or roommates.',
    listerId: 'lister3',
    utilities: 'included',
    createdAt: '2026-01-25',
  },
  {
    id: 'h4',
    photos: [
      'https://images.unsplash.com/photo-1560185007-c5ca9d2c014d?w=800',
      'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=800',
    ],
    formattedAddress: '321 Folsom St, San Francisco, CA 94105',
    city: 'San Francisco',
    state: 'CA',
    zipCode: '94105',
    latitude: 37.7870,
    longitude: -122.3938,
    propertyType: 'apartment',
    bedrooms: 1,
    bathrooms: 1,
    squareFootage: 750,
    rent: 2100,
    features: {
      pool: true,
      garage: true,
      garageSpaces: 1,
      coolingType: 'central',
      heatingType: 'central',
      parking: true,
      laundry: 'in_building',
    },
    yearBuilt: 2022,
    subdivision: 'SOMA',
    hoa: { fee: 350, frequency: 'monthly' },
    availableDate: '2026-02-28',
    description: 'Modern 1BR in new SOMA high-rise. Great amenities and easy commute.',
    listerId: 'lister4',
    utilities: 'partial',
    createdAt: '2026-01-28',
  },
  {
    id: 'h5',
    photos: [
      'https://images.unsplash.com/photo-1484154218962-a197022b5858?w=800',
    ],
    formattedAddress: '555 California St, San Francisco, CA 94104',
    city: 'San Francisco',
    state: 'CA',
    zipCode: '94104',
    latitude: 37.7923,
    longitude: -122.4036,
    propertyType: 'townhouse',
    bedrooms: 2,
    bathrooms: 2,
    squareFootage: 1100,
    rent: 2800,
    features: {
      pool: false,
      garage: true,
      garageSpaces: 1,
      coolingType: 'central',
      heatingType: 'central',
      petFriendly: true,
      parking: true,
      laundry: 'in_building',
    },
    yearBuilt: 1985,
    lotSize: 1800,
    subdivision: 'Nob Hill',
    availableDate: '2026-03-15',
    description: 'Elegant 2BR with updated finishes in prestigious Nob Hill location.',
    listerId: 'lister5',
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
    if (house.features.petFriendly && prefs.mustHaves.some(m => m.toLowerCase().includes('pet'))) {
      reasons.push('Allows pets');
    }
    if (house.features.garage && prefs.mustHaves.some(m => m.toLowerCase().includes('parking') || m.toLowerCase().includes('garage'))) {
      reasons.push('Has garage');
    }
    if (house.features.laundry === 'in_unit' && prefs.mustHaves.some(m => m.toLowerCase().includes('laundry'))) {
      reasons.push('In-unit laundry');
    }
    if (house.features.pool && prefs.mustHaves.some(m => m.toLowerCase().includes('pool'))) {
      reasons.push('Has pool');
    }
    if (prefs.preferredNeighborhoods.length === 0 || 
        prefs.preferredNeighborhoods.some(n => 
          house.city.toLowerCase().includes(n.toLowerCase()) ||
          (house.subdivision?.toLowerCase().includes(n.toLowerCase()))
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
