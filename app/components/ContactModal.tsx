'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Send, Phone, Mail, CheckCircle, Calendar, User } from 'lucide-react';
import type { House } from '../types';

interface ContactModalProps {
  isOpen: boolean;
  onClose: () => void;
  house: House | null;
  onSend: () => void;
}

export default function ContactModal({ isOpen, onClose, house, onSend }: ContactModalProps) {
  const [message, setMessage] = useState('');
  const [name, setName] = useState('');
  const [contactMethod, setContactMethod] = useState<'email' | 'phone'>('email');
  const [contact, setContact] = useState('');
  const [sent, setSent] = useState(false);

  if (!house) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // In real app, this would send to backend
    setSent(true);
    onSend();
  };

  const handleClose = () => {
    setMessage('');
    setName('');
    setContact('');
    setSent(false);
    onClose();
  };

  const defaultMessage = `Hi! I'm interested in your listing at ${house.city}, ${house.state}. I'm looking to move in around ${new Date(house.availableDate).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })} and would love to learn more about the property. Would it be possible to schedule a viewing?`;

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
            className="relative bg-dark-800 w-full sm:max-w-md sm:rounded-2xl rounded-t-2xl overflow-hidden max-h-[90vh] border border-dark-600"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 400, damping: 35 }}
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-dark-600">
              <h2 className="text-lg font-semibold text-slate-100">
                {sent ? 'Message Sent!' : 'Contact Lister'}
              </h2>
              <button
                onClick={handleClose}
                className="w-8 h-8 rounded-full hover:bg-dark-700 flex items-center justify-center transition-colors"
              >
                <X size={18} className="text-slate-400" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto">
              {sent ? (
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
                    Your message has been sent!
                  </h3>
                  <p className="text-slate-400 mb-6">
                    The lister will get back to you soon. Check your {contactMethod} for their response.
                  </p>
                  <button onClick={handleClose} className="btn btn-primary w-full">
                    Done
                  </button>
                </motion.div>
              ) : (
                // Contact Form
                <form onSubmit={handleSubmit}>
                  {/* Property Preview */}
                  <div className="flex items-center gap-3 p-3 bg-dark-700 rounded-xl mb-4 border border-dark-600">
                    <img
                      src={house.photos[0] || 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=200'}
                      alt={`${house.city}, ${house.state}`}
                      className="w-16 h-16 rounded-lg object-cover"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-slate-100">${house.rent.toLocaleString()}/mo</p>
                      <p className="text-sm text-slate-400 truncate">{house.city}, {house.state} {house.zipCode}</p>
                      <p className="text-sm text-slate-500">{house.bedrooms} bed · {house.bathrooms} bath</p>
                    </div>
                  </div>

                  {/* Your Info */}
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-slate-300 mb-2">
                      <User size={14} className="inline mr-1" />
                      Your Name
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Enter your name"
                      className="input"
                      required
                    />
                  </div>

                  {/* Contact Method */}
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-slate-300 mb-2">
                      How should they reach you?
                    </label>
                    <div className="flex gap-2 mb-3">
                      <button
                        type="button"
                        onClick={() => setContactMethod('email')}
                        className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg border-2 transition-all ${
                          contactMethod === 'email'
                            ? 'border-purple-500 bg-purple-600/10 text-purple-300'
                            : 'border-dark-600 text-slate-400 hover:border-dark-500'
                        }`}
                      >
                        <Mail size={16} />
                        Email
                      </button>
                      <button
                        type="button"
                        onClick={() => setContactMethod('phone')}
                        className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg border-2 transition-all ${
                          contactMethod === 'phone'
                            ? 'border-purple-500 bg-purple-600/10 text-purple-300'
                            : 'border-dark-600 text-slate-400 hover:border-dark-500'
                        }`}
                      >
                        <Phone size={16} />
                        Phone
                      </button>
                    </div>
                    <input
                      type={contactMethod === 'email' ? 'email' : 'tel'}
                      value={contact}
                      onChange={(e) => setContact(e.target.value)}
                      placeholder={contactMethod === 'email' ? 'your@email.com' : '(555) 555-5555'}
                      className="input"
                      required
                    />
                  </div>

                  {/* Message */}
                  <div className="mb-6">
                    <label className="block text-sm font-medium text-slate-300 mb-2">
                      Your Message
                    </label>
                    <textarea
                      value={message || defaultMessage}
                      onChange={(e) => setMessage(e.target.value)}
                      rows={4}
                      className="input resize-none"
                      required
                    />
                  </div>

                  {/* Submit */}
                  <button type="submit" className="btn btn-primary w-full">
                    <Send size={18} />
                    Send Message
                  </button>
                </form>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
