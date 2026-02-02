'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAppStore } from '../../../store';
import Header from '../../../components/Header';
import { Shield, Ban, Trash2, AlertTriangle, ChevronRight, UserX } from 'lucide-react';

export default function SafetyPage() {
  const { blockedUsers, unblockUser, roommates, logout } = useAppStore();
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Get blocked roommate details
  const blockedRoommates = blockedUsers
    .map(id => roommates.find(r => r.id === id))
    .filter(Boolean);

  const handleDeleteAccount = () => {
    // In real app, this would call backend to delete account
    logout();
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header title="Privacy & Safety" showBack />

      <main className="flex-1 px-4 py-6 space-y-6">
        {/* Blocked Users */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <h2 className="text-lg font-semibold text-slate-100 mb-3 flex items-center gap-2">
            <Ban size={20} className="text-slate-500" />
            Blocked Users
          </h2>
          
          {blockedRoommates.length > 0 ? (
            <div className="card overflow-hidden">
              {blockedRoommates.map((roommate, index) => (
                <div
                  key={roommate!.id}
                  className={`flex items-center gap-3 p-4 ${
                    index < blockedRoommates.length - 1 ? 'border-b border-dark-600' : ''
                  }`}
                >
                  <img
                    src={roommate!.photos[0] || 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100'}
                    alt={roommate!.name}
                    className="w-12 h-12 rounded-full object-cover opacity-50"
                  />
                  <div className="flex-1">
                    <p className="font-medium text-slate-200">{roommate!.name}</p>
                    <p className="text-sm text-slate-500">Blocked</p>
                  </div>
                  <button
                    onClick={() => unblockUser(roommate!.id)}
                    className="px-3 py-1.5 text-sm text-purple-400 font-medium hover:bg-purple-600/10 rounded-lg transition-colors"
                  >
                    Unblock
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="card p-6 text-center">
              <UserX size={32} className="mx-auto text-slate-600 mb-2" />
              <p className="text-slate-400">No blocked users</p>
              <p className="text-sm text-slate-500 mt-1">
                Users you block won't be able to see your profile or contact you
              </p>
            </div>
          )}
        </motion.section>

        {/* Privacy Info */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <h2 className="text-lg font-semibold text-slate-100 mb-3 flex items-center gap-2">
            <Shield size={20} className="text-purple-400" />
            Your Privacy
          </h2>
          <div className="card p-4 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-purple-600/20 border border-purple-500/30 flex items-center justify-center text-purple-400 flex-shrink-0">
                <Shield size={20} />
              </div>
              <div>
                <p className="font-medium text-slate-200">Your data is protected</p>
                <p className="text-sm text-slate-400">
                  We use encryption to protect your personal information and never share it with third parties without your consent.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-dark-700 flex items-center justify-center text-slate-400 flex-shrink-0">
                <Ban size={20} />
              </div>
              <div>
                <p className="font-medium text-slate-200">Control who sees you</p>
                <p className="text-sm text-slate-400">
                  Block any user to prevent them from seeing your profile or contacting you.
                </p>
              </div>
            </div>
          </div>
        </motion.section>

        {/* Danger Zone */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <h2 className="text-lg font-semibold text-slate-100 mb-3 flex items-center gap-2">
            <AlertTriangle size={20} className="text-rose" />
            Danger Zone
          </h2>
          <div className="card overflow-hidden border border-rose/20">
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="w-full flex items-center gap-4 p-4 hover:bg-rose/5 transition-colors text-left"
            >
              <div className="w-10 h-10 rounded-full bg-rose/10 flex items-center justify-center text-rose">
                <Trash2 size={20} />
              </div>
              <div className="flex-1">
                <p className="font-medium text-rose">Delete Account</p>
                <p className="text-sm text-slate-500">Permanently delete your account and all data</p>
              </div>
              <ChevronRight size={20} className="text-rose/50" />
            </button>
          </div>
        </motion.section>
      </main>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {showDeleteConfirm && (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-dark-950/80"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="card p-6 max-w-sm w-full"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
            >
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-rose/10 flex items-center justify-center">
                <AlertTriangle size={32} className="text-rose" />
              </div>
              <h3 className="text-lg font-bold text-slate-100 text-center mb-2">
                Delete Your Account?
              </h3>
              <p className="text-slate-400 text-center mb-6">
                This action cannot be undone. All your data, saved homes, and matches will be permanently deleted.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  className="btn btn-secondary flex-1"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteAccount}
                  className="btn flex-1 bg-rose text-white hover:bg-rose/90"
                >
                  Delete
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
