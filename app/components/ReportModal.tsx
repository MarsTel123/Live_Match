'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, AlertTriangle, Shield, CheckCircle } from 'lucide-react';

interface ReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  reportedId: string;
  reportedType: 'user' | 'house';
  reportedName: string;
  onSubmit: (reason: string, details: string) => void;
  onBlock?: () => void;
}

const REPORT_REASONS = [
  'Fake profile or scam',
  'Inappropriate content',
  'Harassment or threatening behavior',
  'Misleading information',
  'Spam',
  'Other',
];

export default function ReportModal({ 
  isOpen, 
  onClose, 
  reportedId, 
  reportedType,
  reportedName,
  onSubmit,
  onBlock 
}: ReportModalProps) {
  const [selectedReason, setSelectedReason] = useState('');
  const [details, setDetails] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = () => {
    if (!selectedReason) return;
    onSubmit(selectedReason, details);
    setSubmitted(true);
  };

  const handleClose = () => {
    setSelectedReason('');
    setDetails('');
    setSubmitted(false);
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          {/* Backdrop */}
          <motion.div
            className="absolute inset-0 bg-dark-950/80 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
          />

          {/* Modal Content */}
          <motion.div
            className="relative bg-dark-800 w-full sm:max-w-md sm:rounded-2xl rounded-t-2xl overflow-hidden border border-dark-600"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 400, damping: 35 }}
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-dark-600">
              <div className="flex items-center gap-2 text-rose">
                <AlertTriangle size={20} />
                <h2 className="text-lg font-semibold text-slate-100">
                  Report {reportedType === 'user' ? 'User' : 'Listing'}
                </h2>
              </div>
              <button
                onClick={handleClose}
                className="w-8 h-8 rounded-full hover:bg-dark-700 flex items-center justify-center transition-colors"
              >
                <X size={18} className="text-slate-400" />
              </button>
            </div>

            <div className="p-4 max-h-[70vh] overflow-y-auto">
              {submitted ? (
                // Success State
                <motion.div
                  className="text-center py-8"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                >
                  <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-emerald/20 flex items-center justify-center">
                    <CheckCircle size={32} className="text-emerald" />
                  </div>
                  <h3 className="text-lg font-semibold text-slate-100 mb-2">
                    Report Submitted
                  </h3>
                  <p className="text-slate-400 mb-6">
                    Thank you for helping keep LiveMatch safe. We'll review your report shortly.
                  </p>
                  {onBlock && (
                    <button
                      onClick={() => { onBlock(); handleClose(); }}
                      className="btn btn-secondary w-full mb-3"
                    >
                      <Shield size={18} />
                      Also Block {reportedName}
                    </button>
                  )}
                  <button
                    onClick={handleClose}
                    className="btn btn-primary w-full"
                  >
                    Done
                  </button>
                </motion.div>
              ) : (
                // Report Form
                <>
                  <p className="text-slate-400 text-sm mb-4">
                    You're reporting <span className="font-medium text-slate-200">{reportedName}</span>. 
                    Please select a reason below.
                  </p>

                  {/* Reasons */}
                  <div className="space-y-2 mb-4">
                    {REPORT_REASONS.map((reason) => (
                      <label
                        key={reason}
                        className={`flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer transition-all ${
                          selectedReason === reason
                            ? 'border-purple-500 bg-purple-600/10'
                            : 'border-dark-600 hover:border-dark-500'
                        }`}
                      >
                        <input
                          type="radio"
                          name="reason"
                          value={reason}
                          checked={selectedReason === reason}
                          onChange={(e) => setSelectedReason(e.target.value)}
                          className="sr-only"
                        />
                        <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                          selectedReason === reason ? 'border-purple-500' : 'border-dark-500'
                        }`}>
                          {selectedReason === reason && (
                            <div className="w-2.5 h-2.5 rounded-full bg-purple-500" />
                          )}
                        </div>
                        <span className="text-slate-200">{reason}</span>
                      </label>
                    ))}
                  </div>

                  {/* Additional Details */}
                  <div className="mb-6">
                    <label className="block text-sm font-medium text-slate-300 mb-2">
                      Additional details (optional)
                    </label>
                    <textarea
                      value={details}
                      onChange={(e) => setDetails(e.target.value)}
                      placeholder="Tell us more about what happened..."
                      rows={3}
                      className="input resize-none"
                    />
                  </div>

                  {/* Actions */}
                  <div className="flex gap-3">
                    <button
                      onClick={handleClose}
                      className="btn btn-secondary flex-1"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleSubmit}
                      disabled={!selectedReason}
                      className="btn btn-primary flex-1 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Submit Report
                    </button>
                  </div>
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
