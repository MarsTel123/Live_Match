'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { useAppStore } from '../../../store';
import Header from '../../../components/Header';
import { LIFESTYLE_LABELS, type LifestylePreferences } from '../../../types';
import { Save, CheckCircle, Moon, Sun, Users, Dog, Cigarette, Home, Volume2 } from 'lucide-react';

type LifestyleKey = keyof LifestylePreferences;

const lifestyleOptions: {
  key: LifestyleKey;
  label: string;
  icon: React.ReactNode;
  options: Record<string, string>;
}[] = [
  {
    key: 'cleanliness',
    label: 'Cleanliness',
    icon: <span>✨</span>,
    options: LIFESTYLE_LABELS.cleanliness,
  },
  {
    key: 'sleepSchedule',
    label: 'Sleep Schedule',
    icon: <Moon size={20} />,
    options: LIFESTYLE_LABELS.sleepSchedule,
  },
  {
    key: 'guests',
    label: 'Having Guests',
    icon: <Users size={20} />,
    options: LIFESTYLE_LABELS.guests,
  },
  {
    key: 'pets',
    label: 'Pets',
    icon: <Dog size={20} />,
    options: LIFESTYLE_LABELS.pets,
  },
  {
    key: 'smoking',
    label: 'Smoking',
    icon: <Cigarette size={20} />,
    options: LIFESTYLE_LABELS.smoking,
  },
  {
    key: 'workFromHome',
    label: 'Work From Home',
    icon: <Home size={20} />,
    options: LIFESTYLE_LABELS.workFromHome,
  },
  {
    key: 'noiseLevel',
    label: 'Noise Level',
    icon: <Volume2 size={20} />,
    options: LIFESTYLE_LABELS.noiseLevel,
  },
];

export default function LifestylePage() {
  const { currentUser, updateUserLifestyle } = useAppStore();
  
  const [lifestyle, setLifestyle] = useState<Partial<LifestylePreferences>>({
    cleanliness: currentUser?.lifestyle?.cleanliness || 'clean',
    sleepSchedule: currentUser?.lifestyle?.sleepSchedule || 'flexible',
    guests: currentUser?.lifestyle?.guests || 'sometimes',
    pets: currentUser?.lifestyle?.pets || 'love_pets',
    smoking: currentUser?.lifestyle?.smoking || 'non_smoker',
    workFromHome: currentUser?.lifestyle?.workFromHome || 'sometimes',
    noiseLevel: currentUser?.lifestyle?.noiseLevel || 'moderate',
  });
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    updateUserLifestyle(lifestyle);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleChange = (key: LifestyleKey, value: string) => {
    setLifestyle(prev => ({ ...prev, [key]: value }));
  };

  return (
    <div className="min-h-screen flex flex-col pb-24">
      <Header 
        title="Lifestyle Profile" 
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

      <main className="flex-1 px-4 py-6 space-y-4">
        <p className="text-slate-400 text-sm mb-4">
          Help us find you compatible roommates by sharing your lifestyle preferences.
        </p>

        {lifestyleOptions.map((option, index) => (
          <motion.div
            key={option.key}
            className="card p-4"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
          >
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-purple-600/20 border border-purple-500/30 flex items-center justify-center text-purple-400">
                {option.icon}
              </div>
              <h3 className="font-semibold text-slate-100">{option.label}</h3>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {Object.entries(option.options).map(([value, label]) => (
                <button
                  key={value}
                  onClick={() => handleChange(option.key, value)}
                  className={`py-2.5 px-3 rounded-lg border-2 text-sm font-medium transition-all ${
                    lifestyle[option.key] === value
                      ? 'border-purple-500 bg-purple-600/10 text-purple-300'
                      : 'border-dark-600 text-slate-300 hover:border-dark-500'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </motion.div>
        ))}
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
              Save Lifestyle
            </>
          )}
        </motion.button>
      </div>
    </div>
  );
}
