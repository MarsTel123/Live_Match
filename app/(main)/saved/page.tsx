'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAppStore } from '../../store';
import Header from '../../components/Header';
import EmptyState from '../../components/EmptyState';
import ContactModal from '../../components/ContactModal';
import { 
  Heart, MapPin, Bed, Bath, Calendar, Trash2, 
  MessageCircle, ChevronRight, CheckCircle, Home, Waves, Car, Snowflake, Maximize2
} from 'lucide-react';
import type { House } from '../../types';
import Link from 'next/link';

export default function SavedHomesPage() {
  const { savedHomes, houses, unsaveHome, markHomeContacted } = useAppStore();
  const [selectedHouse, setSelectedHouse] = useState<House | null>(null);
  const [contactModal, setContactModal] = useState<{
    isOpen: boolean;
    house: House | null;
  }>({ isOpen: false, house: null });
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Get saved houses with full details
  const savedHousesList = savedHomes
    .map(saved => {
      const house = houses.find(h => h.id === saved.houseId);
      return house ? { ...house, savedAt: saved.savedAt, contacted: saved.contacted } : null;
    })
    .filter(Boolean) as (House & { savedAt: string; contacted: boolean })[];

  const handleContact = (house: House) => {
    setContactModal({ isOpen: true, house });
  };

  const handleRemove = (houseId: string) => {
    unsaveHome(houseId);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header title="Saved Homes" />

      <main className="flex-1 px-4 py-6">
        {savedHousesList.length > 0 ? (
          <div className="space-y-4">
            <p className="text-slate-400 text-sm mb-4">
              {savedHousesList.length} {savedHousesList.length === 1 ? 'home' : 'homes'} saved
            </p>
            
            <AnimatePresence>
              {savedHousesList.map((house, index) => (
                <motion.div
                  key={house.id}
                  className="card overflow-hidden"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -100 }}
                  transition={{ delay: index * 0.05 }}
                  layout
                >
                  <div className="flex">
                    {/* Image */}
                    <div className="w-28 h-28 flex-shrink-0 relative">
                      <img
                        src={house.photos[0] || 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=400'}
                        alt={`${house.city}, ${house.state}`}
                        className="w-full h-full object-cover"
                      />
                      {house.contacted && (
                        <div className="absolute top-2 left-2 bg-emerald text-white text-xs px-2 py-1 rounded-full flex items-center gap-1">
                          <CheckCircle size={12} />
                          Contacted
                        </div>
                      )}
                    </div>

                    {/* Content */}
                    <div className="flex-1 p-3 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-bold text-slate-100" style={{ fontFamily: 'var(--font-bricolage)' }}>
                            ${house.rent.toLocaleString()}<span className="text-sm font-normal text-slate-500">/mo</span>
                          </p>
                          <p className="text-sm text-slate-400 truncate flex items-center gap-1">
                            <MapPin size={12} />
                            {house.city}, {house.state} {house.zipCode}
                          </p>
                        </div>
                        <button
                          onClick={() => handleRemove(house.id)}
                          className="p-2 hover:bg-dark-700 rounded-lg transition-colors text-slate-500 hover:text-rose"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>

                      <div className="flex items-center gap-3 text-xs text-slate-400 mt-2">
                        <span className="flex items-center gap-1">
                          <Home size={14} /> {house.propertyType}
                        </span>
                        <span className="flex items-center gap-1">
                          <Bed size={14} /> {house.bedrooms}
                        </span>
                        <span className="flex items-center gap-1">
                          <Bath size={14} /> {house.bathrooms}
                        </span>
                        {house.squareFootage && (
                          <span className="flex items-center gap-1">
                            <Maximize2 size={12} /> {house.squareFootage.toLocaleString()}
                          </span>
                        )}
                      </div>

                      {/* Expand/Collapse */}
                      <button
                        onClick={() => setExpandedId(expandedId === house.id ? null : house.id)}
                        className="text-xs text-purple-400 font-medium mt-2 flex items-center gap-1"
                      >
                        {expandedId === house.id ? 'Show less' : 'Show more'}
                        <ChevronRight 
                          size={14} 
                          className={`transition-transform ${expandedId === house.id ? 'rotate-90' : ''}`} 
                        />
                      </button>
                    </div>
                  </div>

                  {/* Expanded Details */}
                  <AnimatePresence>
                    {expandedId === house.id && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden"
                      >
                        <div className="px-4 pb-4 pt-2 border-t border-dark-600">
                          {/* Features Badges */}
                          <div className="flex flex-wrap gap-1.5 mb-3">
                            {house.features.pool && (
                              <span className="tag tag-purple text-xs">
                                <Waves size={12} />
                                Pool
                              </span>
                            )}
                            {house.features.garage && (
                              <span className="tag text-xs">
                                <Car size={12} />
                                {house.features.garageSpaces ? `${house.features.garageSpaces}-Car Garage` : 'Garage'}
                              </span>
                            )}
                            {house.features.coolingType && house.features.coolingType !== 'none' && (
                              <span className="tag text-xs">
                                <Snowflake size={12} />
                                {house.features.coolingType === 'central' ? 'Central A/C' : 'A/C'}
                              </span>
                            )}
                          </div>

                          {/* Nice-to-have details */}
                          <div className="grid grid-cols-2 gap-2 text-xs text-slate-400 mb-3">
                            {house.yearBuilt && (
                              <span>Built: {house.yearBuilt}</span>
                            )}
                            {house.lotSize && (
                              <span>Lot: {house.lotSize.toLocaleString()} sqft</span>
                            )}
                            {house.subdivision && (
                              <span>Area: {house.subdivision}</span>
                            )}
                            {house.hoa?.fee && (
                              <span>HOA: ${house.hoa.fee}/{house.hoa.frequency === 'monthly' ? 'mo' : 'yr'}</span>
                            )}
                          </div>

                          {/* Available Date */}
                          <div className="flex items-center gap-1 text-xs text-slate-500 mb-3">
                            <Calendar size={12} /> 
                            Available {new Date(house.availableDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                          </div>

                          {/* Description */}
                          {house.description && (
                            <p className="text-sm text-slate-400 mb-4">
                              {house.description}
                            </p>
                          )}

                          {/* Actions */}
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleContact(house)}
                              className="btn btn-primary flex-1 py-2 text-sm"
                            >
                              <MessageCircle size={16} />
                              Contact Lister
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        ) : (
          <EmptyState
            icon={<Heart size={40} />}
            title="No saved homes yet"
            description="Start swiping to find homes you love. When you swipe right, they'll appear here."
            action={{
              label: 'Start Swiping',
              href: '/swipe/houses',
            }}
          />
        )}
      </main>

      {/* Contact Modal */}
      <ContactModal
        isOpen={contactModal.isOpen}
        onClose={() => setContactModal({ isOpen: false, house: null })}
        house={contactModal.house}
        onSend={() => {
          if (contactModal.house) {
            markHomeContacted(contactModal.house.id);
          }
        }}
      />
    </div>
  );
}
