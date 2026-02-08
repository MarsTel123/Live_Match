'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAppStore } from '../../store';
import Header from '../../components/Header';
import SwipeCard from '../../components/SwipeCard';
import EmptyState from '../../components/EmptyState';
import { Home, MapPin, GraduationCap, Clock } from 'lucide-react';
import type { House } from '../../types';

// Extended house type with match scoring data from the API
interface ScoredHouseData extends House {
  matchScore?: number;
  matchReasons?: string[];
}

export default function BrowsePage() {
  const {
    houses,
    setHouses,
    currentUser,
    passHouse,
    getUnseenHouses,
    addInterestMatch,
    schools,
  } = useAppStore();

  const [currentIndex, setCurrentIndex] = useState(0);
  const [unseenHouses, setUnseenHouses] = useState<ScoredHouseData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Store match scores/reasons keyed by house ID (from API response)
  const matchDataRef = useRef<Map<string, { matchScore: number; matchReasons: string[] }>>(new Map());

  // Load houses from API on mount
  useEffect(() => {
    async function loadHouses() {
      setIsLoading(true);
      try {
        const params = new URLSearchParams();

        // Get student preferences for filtering
        const sp = currentUser?.studentPreferences;
        if (sp?.budgetMin) params.set('budgetMin', String(sp.budgetMin));
        if (sp?.budgetMax) params.set('budgetMax', String(sp.budgetMax));

        // Use school location for distance filtering
        const school = schools.find(s => s.id === sp?.schoolId);
        if (school) {
          params.set('lat', String(school.latitude));
          params.set('lng', String(school.longitude));
          params.set('radius', String(sp?.locationRadius || 5));
        }

        const res = await fetch(`/api/houses?${params.toString()}`);
        const data = await res.json();
        if (data.houses) {
          const mapped = data.houses.map((h: Record<string, unknown>) => {
            const house: ScoredHouseData = {
              id: h.id as string,
              photos: (h.photos as string[]) || [],
              formattedAddress: h.formatted_address as string,
              city: h.city as string,
              state: h.state as string,
              zipCode: h.zip_code as string,
              latitude: h.latitude as number | undefined,
              longitude: h.longitude as number | undefined,
              propertyType: h.property_type as House['propertyType'],
              bedrooms: h.bedrooms as number,
              bathrooms: h.bathrooms as number,
              squareFootage: h.square_footage as number | undefined,
              rent: h.rent as number,
              features: {
                pool: h.pool as boolean | undefined,
                garage: h.garage as boolean | undefined,
                garageSpaces: h.garage_spaces as number | undefined,
                coolingType: h.cooling_type as 'central' | 'window' | 'none' | undefined,
                heatingType: h.heating_type as 'central' | 'radiator' | 'none' | undefined,
                petFriendly: h.pet_friendly as boolean | undefined,
                parking: h.parking as boolean | undefined,
                laundry: h.laundry as 'in_unit' | 'in_building' | 'nearby' | 'none' | undefined,
                furnished: h.furnished as boolean | undefined,
              },
              schoolId: h.school_id as string | undefined,
              distanceToCampus: h.distance_to_campus as number | undefined,
              availableTerm: h.available_term as House['availableTerm'],
              availableYear: h.available_year as number | undefined,
              minLeaseMonths: h.min_lease_months as number | undefined,
              maxLeaseMonths: h.max_lease_months as number | undefined,
              studentTypesAccepted: (h.student_types_accepted as House['studentTypesAccepted']) || [],
              verificationRequired: (h.verification_required as House['verificationRequired']) || [],
              landlordDealbreakers: (h.landlord_dealbreakers as House['landlordDealbreakers']) || [],
              maxOccupants: h.max_occupants as number | undefined,
              yearBuilt: h.year_built as number | undefined,
              availableDate: h.available_date as string,
              description: h.description as string | undefined,
              listerId: h.lister_id as string,
              listerName: h.lister_name as string | undefined,
              listerEmail: h.lister_email as string | undefined,
              listerPhone: h.lister_phone as string | undefined,
              utilities: h.utilities as House['utilities'],
              deposit: h.deposit as number | undefined,
              createdAt: h.created_at as string,
              matchScore: h.match_score as number | undefined,
              matchReasons: h.match_reasons as string[] | undefined,
            };

            // Cache match data
            if (h.match_score !== undefined) {
              matchDataRef.current.set(house.id, {
                matchScore: h.match_score as number,
                matchReasons: (h.match_reasons as string[]) || [],
              });
            }

            return house;
          });
          setHouses(mapped);
        }
      } catch (err) {
        console.error('Failed to load houses:', err);
      } finally {
        setIsLoading(false);
      }
    }
    loadHouses();
  }, []);

  // Filter houses based on student preferences
  const filteredHouses = useMemo(() => {
    const unseen = getUnseenHouses();
    // Re-attach match data from ref and sort by score
    return (unseen as ScoredHouseData[]).map(h => ({
      ...h,
      matchScore: matchDataRef.current.get(h.id)?.matchScore ?? h.matchScore,
      matchReasons: matchDataRef.current.get(h.id)?.matchReasons ?? h.matchReasons,
    }));
  }, [getUnseenHouses]);

  useEffect(() => {
    setUnseenHouses(filteredHouses);
    setCurrentIndex(0);
  }, [filteredHouses]);

  const currentHouse = unseenHouses[currentIndex];
  const selectedSchool = schools.find(s => s.id === currentUser?.studentPreferences?.schoolId);

  // Fire-and-forget call to the swipe-learn endpoint
  const learnFromSwipe = useCallback((houseId: string, action: 'like' | 'pass') => {
    fetch('/api/swipe-learn', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ houseId, action }),
    }).catch(err => console.error('Swipe-learn failed:', err));
  }, []);

  const handleSwipe = useCallback(async (direction: 'left' | 'right') => {
    if (!currentHouse) return;

    if (direction === 'right') {
      // Express interest via API
      try {
        const res = await fetch('/api/interest', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ houseId: currentHouse.id }),
        });
        const data = await res.json();

        if (!res.ok) {
          setError(data.error || 'Failed to express interest');
          return;
        }

        // Add to local state
        if (data.interest) {
          addInterestMatch(data.interest);
        }
        setError(null);

        // Learn from like (fire-and-forget)
        learnFromSwipe(currentHouse.id, 'like');
      } catch (err) {
        console.error('Failed to express interest:', err);
        setError('Something went wrong. Please try again.');
        return;
      }
    } else {
      passHouse(currentHouse.id);
      // Learn from pass (fire-and-forget)
      learnFromSwipe(currentHouse.id, 'pass');
    }

    // Remove card with animation
    setTimeout(() => {
      setUnseenHouses(prev => prev.filter(h => h.id !== currentHouse.id));
    }, 300);
  }, [currentHouse, passHouse, addInterestMatch, learnFromSwipe]);

  const getMatchReasons = (house: ScoredHouseData): string[] => {
    // Use server-computed match reasons if available
    if (house.matchReasons && house.matchReasons.length > 0) {
      return house.matchReasons.slice(0, 4);
    }

    // Fallback: compute client-side
    const reasons: string[] = [];

    if (house.distanceToCampus !== undefined && house.distanceToCampus !== null) {
      reasons.push(`${house.distanceToCampus.toFixed(1)} mi from campus`);
    }

    const prefs = currentUser?.studentPreferences;
    if (prefs) {
      if (house.rent >= prefs.budgetMin && house.rent <= prefs.budgetMax) {
        reasons.push('Within budget');
      }
      if (house.availableTerm && house.availableYear) {
        reasons.push(`Available ${house.availableTerm.charAt(0).toUpperCase() + house.availableTerm.slice(1)} ${house.availableYear}`);
      }
    }

    return reasons.slice(0, 3);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header showNotifications />
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <motion.div className="w-10 h-10 border-2 border-purple-400/30 border-t-purple-400 rounded-full mx-auto"
              animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }} />
            <p className="text-slate-400 mt-4">Finding homes near campus...</p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header showNotifications />

      <main className="flex-1 flex flex-col items-center justify-center px-4 py-6">
        {/* Campus Badge */}
        {selectedSchool && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
            className="mb-3 px-4 py-2 bg-purple-600/20 border border-purple-500/30 rounded-full flex items-center gap-2">
            <GraduationCap size={14} className="text-purple-400" />
            <span className="text-sm text-purple-300">
              Near <span className="font-medium">{selectedSchool.name}</span>
            </span>
          </motion.div>
        )}

        {/* Error Message */}
        {error && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="mb-4 px-4 py-2 bg-red-600/20 border border-red-500/30 rounded-xl text-sm text-red-300 max-w-sm text-center">
            {error}
          </motion.div>
        )}

        {unseenHouses.length > 0 ? (
          <>
            <div className="relative w-full max-w-[380px] aspect-[3/4.5] mb-24">
              <AnimatePresence>
                {unseenHouses[currentIndex + 1] && (
                  <motion.div className="absolute inset-0" initial={{ scale: 0.95, opacity: 0.5 }} animate={{ scale: 0.95, opacity: 0.7 }}
                    style={{ transform: 'translateY(8px)' }}>
                    <div className="card w-full h-full bg-dark-700" />
                  </motion.div>
                )}
                {currentHouse && (
                  <SwipeCard key={currentHouse.id} item={currentHouse} type="house" onSwipe={handleSwipe}
                    matchReasons={getMatchReasons(currentHouse)}
                    matchScore={currentHouse.matchScore} />
                )}
              </AnimatePresence>
            </div>
            <motion.p className="text-slate-500 text-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              {unseenHouses.length} {unseenHouses.length === 1 ? 'home' : 'homes'} near campus
            </motion.p>
          </>
        ) : (
          <EmptyState
            icon={<Home size={40} />}
            title="No more homes near campus"
            description="You've seen all available listings near your campus. Check back later for new listings, or update your preferences for a wider search."
          />
        )}
      </main>
    </div>
  );
}
