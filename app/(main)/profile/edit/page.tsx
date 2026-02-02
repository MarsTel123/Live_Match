'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { useAppStore } from '../../../store';
import Header from '../../../components/Header';
import { Camera, Save, CheckCircle, X, Plus } from 'lucide-react';

export default function EditProfilePage() {
  const { currentUser, setUser } = useAppStore();
  
  const [name, setName] = useState(currentUser?.name || '');
  const [bio, setBio] = useState(currentUser?.bio || '');
  const [age, setAge] = useState(currentUser?.age?.toString() || '');
  const [photos, setPhotos] = useState<string[]>(currentUser?.photos || []);
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    if (!currentUser) return;
    
    setUser({
      ...currentUser,
      name,
      bio,
      age: age ? parseInt(age) : undefined,
      photos,
    });
    
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const addPhoto = () => {
    // In real app, this would open file picker or camera
    // For demo, add a placeholder
    const placeholders = [
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400',
      'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400',
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400',
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400',
    ];
    const unusedPhoto = placeholders.find(p => !photos.includes(p));
    if (unusedPhoto) {
      setPhotos([...photos, unusedPhoto]);
    }
  };

  const removePhoto = (index: number) => {
    setPhotos(photos.filter((_, i) => i !== index));
  };

  return (
    <div className="min-h-screen flex flex-col pb-24">
      <Header 
        title="Edit Profile" 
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
        {/* Photos */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <h2 className="text-lg font-semibold text-slate-100 mb-3">Photos</h2>
          <div className="grid grid-cols-3 gap-2">
            {photos.map((photo, index) => (
              <div key={index} className="relative aspect-square rounded-xl overflow-hidden bg-dark-700">
                <img src={photo} alt="" className="w-full h-full object-cover" />
                <button
                  onClick={() => removePhoto(index)}
                  className="absolute top-1 right-1 w-6 h-6 rounded-full bg-dark-900/80 text-white flex items-center justify-center"
                >
                  <X size={14} />
                </button>
                {index === 0 && (
                  <span className="absolute bottom-1 left-1 text-xs bg-purple-600 text-white px-2 py-0.5 rounded-full">
                    Main
                  </span>
                )}
              </div>
            ))}
            {photos.length < 4 && (
              <button
                onClick={addPhoto}
                className="aspect-square rounded-xl border-2 border-dashed border-dark-500 flex flex-col items-center justify-center gap-1 text-slate-500 hover:border-purple-500 hover:text-purple-400 transition-colors"
              >
                <Plus size={24} />
                <span className="text-xs">Add photo</span>
              </button>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-2">
            Add up to 4 photos. First photo is your main profile picture.
          </p>
        </motion.section>

        {/* Basic Info */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <h2 className="text-lg font-semibold text-slate-100 mb-3">Basic Info</h2>
          <div className="card p-4 space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Display Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                className="input"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Age
              </label>
              <input
                type="number"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                placeholder="Your age"
                min="18"
                max="100"
                className="input"
              />
            </div>
          </div>
        </motion.section>

        {/* Bio */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
        >
          <h2 className="text-lg font-semibold text-slate-100 mb-3">About You</h2>
          <div className="card p-4">
            <textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell potential roommates a bit about yourself..."
              rows={4}
              maxLength={300}
              className="input resize-none"
            />
            <p className="text-xs text-slate-500 mt-2 text-right">
              {bio.length}/300 characters
            </p>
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
              Save Changes
            </>
          )}
        </motion.button>
      </div>
    </div>
  );
}
