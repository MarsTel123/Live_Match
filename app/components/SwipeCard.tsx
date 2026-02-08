'use client';

import { useState, useRef } from 'react';
import { motion, useMotionValue, useTransform, PanInfo } from 'framer-motion';
import { Heart, X, ChevronLeft, ChevronRight, MapPin, Bed, Bath, Calendar, DollarSign, Sparkles, Car, Snowflake, Home, Waves, Maximize2 } from 'lucide-react';
import type { House, Roommate } from '../types';

interface SwipeCardProps {
  item: House | Roommate;
  type: 'house' | 'roommate';
  onSwipe: (direction: 'left' | 'right') => void;
  matchReasons?: string[];
  matchScore?: number; // 0-100 recommendation score
}

const isHouse = (item: House | Roommate): item is House => {
  return 'bedrooms' in item && 'propertyType' in item;
};

// Property type display labels
const propertyTypeLabels: Record<string, string> = {
  apartment: 'Apartment',
  house: 'House',
  condo: 'Condo',
  townhouse: 'Townhouse',
  studio: 'Studio',
};

// Get match score badge color based on score
function getMatchScoreColor(score: number): string {
  if (score >= 80) return 'bg-emerald-500';
  if (score >= 60) return 'bg-purple-500';
  if (score >= 40) return 'bg-amber-500';
  return 'bg-slate-500';
}

function getMatchScoreTextColor(score: number): string {
  if (score >= 80) return 'text-emerald-400';
  if (score >= 60) return 'text-purple-400';
  if (score >= 40) return 'text-amber-400';
  return 'text-slate-400';
}

export default function SwipeCard({ item, type, onSwipe, matchReasons = [], matchScore }: SwipeCardProps) {
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);
  const [exitDirection, setExitDirection] = useState<'left' | 'right' | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-300, 0, 300], [-25, 0, 25]);
  const likeOpacity = useTransform(x, [0, 100], [0, 1]);
  const nopeOpacity = useTransform(x, [-100, 0], [1, 0]);

  const photos = item.photos.length > 0 ? item.photos : ['https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=800'];

  const handleDragEnd = (_: unknown, info: PanInfo) => {
    if (Math.abs(info.offset.x) > 120) {
      const direction = info.offset.x > 0 ? 'right' : 'left';
      setExitDirection(direction);
      setTimeout(() => onSwipe(direction), 200);
    }
  };

  const nextPhoto = () => {
    setCurrentPhotoIndex((prev) => (prev + 1) % photos.length);
  };

  const prevPhoto = () => {
    setCurrentPhotoIndex((prev) => (prev - 1 + photos.length) % photos.length);
  };

  const handleButtonSwipe = (direction: 'left' | 'right') => {
    setExitDirection(direction);
    setTimeout(() => onSwipe(direction), 200);
  };

  return (
    <div className="relative w-full max-w-[380px] aspect-[3/4.5]">
      <motion.div
        ref={cardRef}
        className={`card card-elevated absolute inset-0 cursor-grab active:cursor-grabbing ${
          exitDirection === 'left' ? 'animate-slide-out-left' : 
          exitDirection === 'right' ? 'animate-slide-out-right' : ''
        }`}
        style={{ x, rotate }}
        drag="x"
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.9}
        onDragEnd={handleDragEnd}
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 300, damping: 25 }}
      >
        {/* Photo Section */}
        <div className="relative h-[55%] bg-dark-700 overflow-hidden">
          <motion.img
            key={currentPhotoIndex}
            src={photos[currentPhotoIndex]}
            alt={isHouse(item) ? `${item.city}, ${item.state}` : item.name}
            className="w-full h-full object-cover"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
          />
          
          {/* Photo Navigation */}
          {photos.length > 1 && (
            <>
              <button
                onClick={(e) => { e.stopPropagation(); prevPhoto(); }}
                className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-dark-900/70 backdrop-blur-sm flex items-center justify-center text-slate-200 hover:bg-dark-800/90 transition-colors"
              >
                <ChevronLeft size={18} />
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); nextPhoto(); }}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-dark-900/70 backdrop-blur-sm flex items-center justify-center text-slate-200 hover:bg-dark-800/90 transition-colors"
              >
                <ChevronRight size={18} />
              </button>
              {/* Photo Dots */}
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
                {photos.map((_, i) => (
                  <div
                    key={i}
                    className={`w-2 h-2 rounded-full transition-colors ${
                      i === currentPhotoIndex ? 'bg-purple-400' : 'bg-white/40'
                    }`}
                  />
                ))}
              </div>
            </>
          )}
          
          {/* Match Score Badge */}
          {matchScore !== undefined && matchScore > 0 && (
            <div className={`absolute top-3 left-3 z-10 px-2.5 py-1 rounded-full ${getMatchScoreColor(matchScore)}/90 backdrop-blur-sm flex items-center gap-1.5 shadow-lg`}>
              <Sparkles size={12} className="text-white" />
              <span className="text-white text-xs font-bold">{matchScore}% Match</span>
            </div>
          )}

          {/* Swipe Indicators */}
          <motion.div
            className="absolute top-4 left-4 px-4 py-2 bg-emerald/90 text-white font-bold rounded-lg rotate-[-12deg]"
            style={{ opacity: likeOpacity }}
          >
            LIKE
          </motion.div>
          <motion.div
            className="absolute top-4 right-4 px-4 py-2 bg-rose/90 text-white font-bold rounded-lg rotate-12"
            style={{ opacity: nopeOpacity }}
          >
            NOPE
          </motion.div>
        </div>

        {/* Content Section */}
        <div className="p-4 h-[45%] flex flex-col">
          {isHouse(item) ? (
            // House Card Content
            <>
              {/* Price + Property Type */}
              <div className="flex items-start justify-between mb-2">
                <div>
                  <h3 className="text-xl font-bold text-slate-100" style={{ fontFamily: 'var(--font-bricolage)' }}>
                    ${item.rent.toLocaleString()}<span className="text-sm font-normal text-slate-500">/mo</span>
                  </h3>
                  <p className="flex items-center gap-1 text-slate-400 text-sm mt-0.5">
                    <Home size={14} />
                    {propertyTypeLabels[item.propertyType] || item.propertyType}
                  </p>
                </div>
                <div className="flex gap-3 text-sm text-slate-300">
                  <span className="flex items-center gap-1">
                    <Bed size={16} /> {item.bedrooms}
                  </span>
                  <span className="flex items-center gap-1">
                    <Bath size={16} /> {item.bathrooms}
                  </span>
                  {item.squareFootage && (
                    <span className="flex items-center gap-1">
                      <Maximize2 size={14} /> {item.squareFootage.toLocaleString()}
                    </span>
                  )}
                </div>
              </div>

              {/* Location */}
              <div className="flex items-center gap-1 text-sm text-slate-400 mb-2">
                <MapPin size={14} />
                {item.city}, {item.state} {item.zipCode}
              </div>

              {/* Available Date */}
              <div className="flex items-center gap-1 text-sm text-slate-500 mb-3">
                <Calendar size={14} />
                Available {new Date(item.availableDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
              </div>

              {/* Feature Badges - Only key features */}
              <div className="flex flex-wrap gap-1.5 mb-3">
                {item.features.pool && (
                  <span className="tag tag-purple">
                    <Waves size={14} />
                    Pool
                  </span>
                )}
                {item.features.garage && (
                  <span className="tag">
                    <Car size={14} />
                    {item.features.garageSpaces ? `${item.features.garageSpaces}-Car Garage` : 'Garage'}
                  </span>
                )}
                {item.features.coolingType && item.features.coolingType !== 'none' && (
                  <span className="tag">
                    <Snowflake size={14} />
                    {item.features.coolingType === 'central' ? 'Central A/C' : 'A/C'}
                  </span>
                )}
              </div>

              {/* Match Reasons */}
              {matchReasons.length > 0 && (
                <div className="mt-auto p-3 bg-purple-600/10 border border-purple-500/20 rounded-xl">
                  <p className="flex items-center gap-1.5 text-purple-300 text-sm font-medium">
                    <Sparkles size={14} className="text-purple-400" />
                    {matchReasons.join(' • ')}
                  </p>
                </div>
              )}
            </>
          ) : (
            // Roommate Card Content
            <>
              <div className="mb-2">
                <h3 className="text-xl font-bold text-slate-100" style={{ fontFamily: 'var(--font-bricolage)' }}>
                  {item.name}, {item.age}
                </h3>
                {item.occupation && (
                  <p className="text-slate-400 text-sm">{item.occupation}</p>
                )}
              </div>

              <div className="flex items-center gap-3 text-sm text-slate-400 mb-3">
                <span className="flex items-center gap-1">
                  <DollarSign size={14} />
                  ${item.budgetMin.toLocaleString()}-${item.budgetMax.toLocaleString()}
                </span>
                <span className="flex items-center gap-1">
                  <Calendar size={14} />
                  {new Date(item.moveInDate).toLocaleDateString('en-US', { month: 'short' })}
                </span>
              </div>

              <p className="text-slate-300 text-sm line-clamp-2 mb-3">{item.bio}</p>

              {/* Lifestyle Tags */}
              <div className="flex flex-wrap gap-1.5 mt-auto">
                <span className="tag tag-purple">{item.lifestyle.cleanliness === 'very_clean' ? '✨ Very Clean' : item.lifestyle.cleanliness === 'clean' ? '🧹 Clean' : '🏠 Moderate'}</span>
                <span className="tag">{item.lifestyle.sleepSchedule === 'early_bird' ? '🌅 Early Bird' : item.lifestyle.sleepSchedule === 'night_owl' ? '🦉 Night Owl' : '⏰ Flexible'}</span>
                <span className="tag">{item.lifestyle.pets === 'have_pets' ? '🐾 Has Pets' : item.lifestyle.pets === 'love_pets' ? '🐕 Pet Lover' : '🚫 No Pets'}</span>
                <span className="tag">{item.lifestyle.workFromHome === 'always' ? '💻 WFH' : item.lifestyle.workFromHome === 'sometimes' ? '🏢 Hybrid' : '🏢 Office'}</span>
              </div>
            </>
          )}
        </div>
      </motion.div>

      {/* Action Buttons */}
      <div className="absolute -bottom-20 left-1/2 -translate-x-1/2 flex items-center gap-6">
        <motion.button
          onClick={() => handleButtonSwipe('left')}
          className="w-16 h-16 rounded-full bg-dark-700 border border-dark-500 shadow-lg flex items-center justify-center text-rose hover:scale-110 hover:border-rose/50 transition-all"
          whileTap={{ scale: 0.9 }}
        >
          <X size={28} strokeWidth={2.5} />
        </motion.button>
        <motion.button
          onClick={() => handleButtonSwipe('right')}
          className="w-16 h-16 rounded-full bg-purple-600 shadow-lg flex items-center justify-center text-white hover:scale-110 transition-transform animate-pulse-glow"
          whileTap={{ scale: 0.9 }}
        >
          <Heart size={28} strokeWidth={2.5} />
        </motion.button>
      </div>
    </div>
  );
}
