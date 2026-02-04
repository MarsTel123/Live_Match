'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useAppStore } from '../../store';
import Header from '../../components/Header';
import LocationSearch from '../../components/LocationSearch';
import { MUST_HAVE_OPTIONS, type LookingFor, type SearchLocation } from '../../types';
import { 
  ArrowLeft, Save, Home, Users, Heart, 
  DollarSign, MapPin, Calendar, CheckCircle, Sparkles 
} from 'lucide-react';

export default function PreferencesPage() {
  const router = useRouter();
  const { currentUser, updateUserPreferences } = useAppStore();
  
  const [lookingFor, setLookingFor] = useState<LookingFor>(currentUser?.preferences.lookingFor || 'both');
  const [budgetMin, setBudgetMin] = useState(currentUser?.preferences.budgetMin || 1000);
  const [budgetMax, setBudgetMax] = useState(currentUser?.preferences.budgetMax || 3000);
  const [locationRadius, setLocationRadius] = useState(currentUser?.preferences.locationRadius || 10);
  const [searchLocation, setSearchLocation] = useState<SearchLocation | null>(
    currentUser?.preferences.searchLocation || null
  );
  const [moveInDate, setMoveInDate] = useState(
    currentUser?.preferences.moveInDate 
      ? new Date(currentUser.preferences.moveInDate).toISOString().split('T')[0]
      : ''
  );
  const [mustHaves, setMustHaves] = useState<string[]>(currentUser?.preferences.mustHaves || []);
  const [niceToHaves, setNiceToHaves] = useState<string[]>(currentUser?.preferences.niceToHaves || []);
  const [neighborhoods, setNeighborhoods] = useState<string[]>(currentUser?.preferences.preferredNeighborhoods || []);
  const [newNeighborhood, setNewNeighborhood] = useState('');
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    updateUserPreferences({
      lookingFor,
      budgetMin,
      budgetMax,
      locationRadius,
      searchLocation,
      moveInDate: moveInDate || new Date().toISOString(),
      mustHaves,
      niceToHaves,
      preferredNeighborhoods: neighborhoods,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const toggleMustHave = (item: string) => {
    if (mustHaves.includes(item)) {
      setMustHaves(mustHaves.filter(i => i !== item));
    } else {
      setMustHaves([...mustHaves, item]);
      // Remove from nice-to-haves if it was there
      setNiceToHaves(niceToHaves.filter(i => i !== item));
    }
  };

  const toggleNiceToHave = (item: string) => {
    if (niceToHaves.includes(item)) {
      setNiceToHaves(niceToHaves.filter(i => i !== item));
    } else if (!mustHaves.includes(item)) {
      setNiceToHaves([...niceToHaves, item]);
    }
  };

  const addNeighborhood = () => {
    if (newNeighborhood.trim() && !neighborhoods.includes(newNeighborhood.trim())) {
      setNeighborhoods([...neighborhoods, newNeighborhood.trim()]);
      setNewNeighborhood('');
    }
  };

  return (
    <div className="min-h-screen flex flex-col pb-24">
      <Header 
        title="Preferences" 
        showBack 
        rightAction={
          <motion.button
            onClick={handleSave}
            className={`px-4 py-2 rounded-lg font-medium transition-all ${
              saved 
                ? 'bg-emerald text-white' 
                : 'bg-purple-600 text-white hover:bg-purple-500'
            }`}
            whileTap={{ scale: 0.95 }}
          >
            {saved ? <CheckCircle size={18} /> : <Save size={18} />}
          </motion.button>
        }
      />

      <main className="flex-1 px-4 py-6 space-y-6">
        {/* Looking For */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <h2 className="text-lg font-semibold text-slate-100 mb-3">Looking for</h2>
          <div className="grid grid-cols-3 gap-2">
            {[
              { value: 'house', icon: <Home size={20} />, label: 'Homes' },
              { value: 'roommate', icon: <Users size={20} />, label: 'Roommates' },
              { value: 'both', icon: <Heart size={20} />, label: 'Both' },
            ].map((option) => (
              <button
                key={option.value}
                onClick={() => setLookingFor(option.value as LookingFor)}
                className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all ${
                  lookingFor === option.value
                    ? 'border-purple-500 bg-purple-600/10 text-purple-400'
                    : 'border-dark-600 text-slate-400 hover:border-dark-500'
                }`}
              >
                {option.icon}
                <span className="text-sm font-medium">{option.label}</span>
              </button>
            ))}
          </div>
        </motion.section>

        {/* Budget */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
        >
          <h2 className="text-lg font-semibold text-slate-100 mb-3 flex items-center gap-2">
            <DollarSign size={20} className="text-purple-400" />
            Budget
          </h2>
          <div className="card p-4">
            <p className="text-center text-2xl font-bold text-slate-100 mb-4" style={{ fontFamily: 'var(--font-bricolage)' }}>
              ${budgetMin.toLocaleString()} - ${budgetMax.toLocaleString()}
              <span className="text-sm font-normal text-slate-500">/mo</span>
            </p>
            <div className="space-y-4">
              <div>
                <label className="text-sm text-slate-400">Minimum</label>
                <input
                  type="range"
                  min="500"
                  max="5000"
                  step="100"
                  value={budgetMin}
                  onChange={(e) => {
                    const val = parseInt(e.target.value);
                    setBudgetMin(val);
                    if (val > budgetMax) setBudgetMax(val);
                  }}
                  className="w-full mt-1"
                />
              </div>
              <div>
                <label className="text-sm text-slate-400">Maximum</label>
                <input
                  type="range"
                  min="500"
                  max="10000"
                  step="100"
                  value={budgetMax}
                  onChange={(e) => {
                    const val = parseInt(e.target.value);
                    setBudgetMax(val);
                    if (val < budgetMin) setBudgetMin(val);
                  }}
                  className="w-full mt-1"
                />
              </div>
            </div>
          </div>
        </motion.section>

        {/* Location */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <h2 className="text-lg font-semibold text-slate-100 mb-3 flex items-center gap-2">
            <MapPin size={20} className="text-purple-400" />
            Location
          </h2>
          <div className="card p-4 space-y-5">
            {/* Search Location */}
            <div>
              <label className="text-sm text-slate-400 mb-2 block">
                Search center
              </label>
              <LocationSearch
                value={searchLocation}
                onChange={(location) => setSearchLocation(location)}
                placeholder="Search for an address or city..."
              />
              <p className="text-xs text-slate-500 mt-2">
                We'll show you homes within your search radius of this location
              </p>
            </div>

            {/* Search Radius */}
            <div>
              <label className="text-sm text-slate-400">
                Search radius: <span className="text-purple-400 font-medium">{locationRadius} miles</span>
              </label>
              <input
                type="range"
                min="1"
                max="50"
                value={locationRadius}
                onChange={(e) => setLocationRadius(parseInt(e.target.value))}
                className="w-full mt-2"
              />
              <div className="flex justify-between text-xs text-slate-500 mt-1">
                <span>1 mi</span>
                <span>25 mi</span>
                <span>50 mi</span>
              </div>
            </div>

            {/* Preferred Neighborhoods */}
            <div>
              <label className="text-sm text-slate-400 mb-2 block">
                Preferred neighborhoods <span className="text-slate-500">(optional)</span>
              </label>
              <div className="flex gap-2 mb-2">
                <input
                  type="text"
                  value={newNeighborhood}
                  onChange={(e) => setNewNeighborhood(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addNeighborhood()}
                  placeholder="Add neighborhood"
                  className="input flex-1"
                />
                <button onClick={addNeighborhood} className="btn btn-secondary">
                  Add
                </button>
              </div>
              {neighborhoods.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {neighborhoods.map((hood) => (
                    <span
                      key={hood}
                      className="tag tag-purple cursor-pointer"
                      onClick={() => setNeighborhoods(neighborhoods.filter(n => n !== hood))}
                    >
                      {hood}
                      <span className="ml-1">&times;</span>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </motion.section>

        {/* Move-in Date */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
        >
          <h2 className="text-lg font-semibold text-slate-100 mb-3 flex items-center gap-2">
            <Calendar size={20} className="text-purple-400" />
            Move-in Date
          </h2>
          <div className="card p-4">
            <input
              type="date"
              value={moveInDate}
              onChange={(e) => setMoveInDate(e.target.value)}
              min={new Date().toISOString().split('T')[0]}
              className="input"
            />
          </div>
        </motion.section>

        {/* Must-haves */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <h2 className="text-lg font-semibold text-slate-100 mb-1">Must-haves</h2>
          <p className="text-sm text-slate-400 mb-3">Homes without these will be filtered out</p>
          <div className="flex flex-wrap gap-2">
            {MUST_HAVE_OPTIONS.map((option) => (
              <button
                key={option}
                onClick={() => toggleMustHave(option)}
                className={`tag transition-all ${
                  mustHaves.includes(option) ? 'tag-purple' : 'hover:bg-dark-600'
                }`}
              >
                {mustHaves.includes(option) && <CheckCircle size={14} />}
                {option}
              </button>
            ))}
          </div>
        </motion.section>

        {/* Nice-to-haves */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
        >
          <h2 className="text-lg font-semibold text-slate-100 mb-1 flex items-center gap-2">
            <Sparkles size={18} className="text-purple-400" />
            Nice-to-haves
          </h2>
          <p className="text-sm text-slate-400 mb-3">These help rank listings but won't exclude them</p>
          <div className="flex flex-wrap gap-2">
            {MUST_HAVE_OPTIONS.filter(opt => !mustHaves.includes(opt)).map((option) => (
              <button
                key={option}
                onClick={() => toggleNiceToHave(option)}
                className={`tag transition-all ${
                  niceToHaves.includes(option) ? 'tag-emerald' : 'hover:bg-dark-600'
                }`}
              >
                {niceToHaves.includes(option) && <CheckCircle size={14} />}
                {option}
              </button>
            ))}
          </div>
        </motion.section>
      </main>

      {/* Save Button (Floating) */}
      <div className="fixed bottom-20 left-0 right-0 px-4 pb-4 bg-gradient-to-t from-dark-900 to-transparent pt-8">
        <motion.button
          onClick={handleSave}
          className={`btn w-full py-4 ${
            saved 
              ? 'bg-emerald text-white' 
              : 'btn-primary'
          }`}
          whileTap={{ scale: 0.98 }}
        >
          {saved ? (
            <>
              <CheckCircle size={20} />
              Saved!
            </>
          ) : (
            <>
              <Save size={20} />
              Save Preferences
            </>
          )}
        </motion.button>
      </div>
    </div>
  );
}
