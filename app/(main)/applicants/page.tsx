'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence, useMotionValue, useTransform, PanInfo } from 'framer-motion';
import { useAppStore } from '../../store';
import Header from '../../components/Header';
import EmptyState from '../../components/EmptyState';
import {
  STUDENT_TYPE_LABELS,
  FUNDING_SOURCE_LABELS,
  MATCH_STAGE_LABELS,
} from '../../types';
import type { InterestMatchWithDetails, StudentType, FundingSource } from '../../types';
import {
  UserSearch, CheckCircle, X, GraduationCap, DollarSign,
  ShieldCheck, MessageCircle, Calendar, ChevronRight, ChevronLeft,
  Heart, MapPin, Briefcase, Phone, Mail,
} from 'lucide-react';

// ============================================================
// Applicant Swipe Card Component
// ============================================================

interface ApplicantSwipeCardProps {
  applicant: InterestMatchWithDetails;
  onSwipe: (direction: 'left' | 'right') => void;
}

function ApplicantSwipeCard({ applicant, onSwipe }: ApplicantSwipeCardProps) {
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);
  const [exitDirection, setExitDirection] = useState<'left' | 'right' | null>(null);

  const x = useMotionValue(0);
  const rotate = useTransform(x, [-300, 0, 300], [-15, 0, 15]);
  const approveOpacity = useTransform(x, [0, 100], [0, 1]);
  const declineOpacity = useTransform(x, [-100, 0], [1, 0]);

  const student = applicant.student as Record<string, unknown> | undefined;
  const house = applicant.house as Record<string, unknown> | undefined;
  const photos = (student?.photos as string[]) || [];
  const displayPhotos = photos.length > 0 ? photos : [];

  const handleDragEnd = (_: unknown, info: PanInfo) => {
    if (Math.abs(info.offset.x) > 120) {
      const direction = info.offset.x > 0 ? 'right' : 'left';
      setExitDirection(direction);
      setTimeout(() => onSwipe(direction), 200);
    }
  };

  const handleButtonSwipe = (direction: 'left' | 'right') => {
    setExitDirection(direction);
    setTimeout(() => onSwipe(direction), 200);
  };

  const nextPhoto = () => {
    if (displayPhotos.length > 1) {
      setCurrentPhotoIndex((prev) => (prev + 1) % displayPhotos.length);
    }
  };

  const prevPhoto = () => {
    if (displayPhotos.length > 1) {
      setCurrentPhotoIndex((prev) => (prev - 1 + displayPhotos.length) % displayPhotos.length);
    }
  };

  const studentName = (student?.name as string) || 'Student';
  const studentAge = student?.age as number | undefined;
  const studentType = student?.student_type as StudentType | undefined;
  const graduationYear = student?.graduation_year as number | undefined;
  const fundingSources = (student?.funding_sources as FundingSource[]) || [];
  const bio = (student?.bio as string) || '';
  const occupation = student?.occupation as string | undefined;
  const eduVerified = student?.edu_email_verified === true;
  const phoneVerified = student?.phone_verified === true;

  const houseAddress = house?.formatted_address as string | undefined;
  const houseRent = house?.rent as number | undefined;

  return (
    <div className="relative w-full max-w-[380px] aspect-[3/4.5]">
      <motion.div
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
        {/* Photo / Avatar Section */}
        <div className="relative h-[40%] bg-dark-700 overflow-hidden">
          {displayPhotos.length > 0 ? (
            <>
              <motion.img
                key={currentPhotoIndex}
                src={displayPhotos[currentPhotoIndex]}
                alt={studentName}
                className="w-full h-full object-cover"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.3 }}
              />
              {displayPhotos.length > 1 && (
                <>
                  <button onClick={(e) => { e.stopPropagation(); prevPhoto(); }}
                    className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-dark-900/70 backdrop-blur-sm flex items-center justify-center text-slate-200 hover:bg-dark-800/90 transition-colors">
                    <ChevronLeft size={18} />
                  </button>
                  <button onClick={(e) => { e.stopPropagation(); nextPhoto(); }}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-dark-900/70 backdrop-blur-sm flex items-center justify-center text-slate-200 hover:bg-dark-800/90 transition-colors">
                    <ChevronRight size={18} />
                  </button>
                  <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
                    {displayPhotos.map((_, i) => (
                      <div key={i} className={`w-2 h-2 rounded-full transition-colors ${i === currentPhotoIndex ? 'bg-purple-400' : 'bg-white/40'}`} />
                    ))}
                  </div>
                </>
              )}
            </>
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-purple-600/30 to-dark-700">
              <GraduationCap size={64} className="text-purple-400/50" />
            </div>
          )}

          {/* Swipe Indicators */}
          <motion.div className="absolute top-4 left-4 px-4 py-2 bg-emerald-500/90 text-white font-bold rounded-lg -rotate-12"
            style={{ opacity: approveOpacity }}>
            APPROVE
          </motion.div>
          <motion.div className="absolute top-4 right-4 px-4 py-2 bg-rose-500/90 text-white font-bold rounded-lg rotate-12"
            style={{ opacity: declineOpacity }}>
            DECLINE
          </motion.div>
        </div>

        {/* Content Section */}
        <div className="p-4 h-[60%] flex flex-col overflow-y-auto">
          {/* Name & Verification */}
          <div className="flex items-center gap-2 mb-1">
            <h3 className="text-xl font-bold text-slate-100" style={{ fontFamily: 'var(--font-bricolage)' }}>
              {studentName}{studentAge ? `, ${studentAge}` : ''}
            </h3>
            {eduVerified && <ShieldCheck size={16} className="text-emerald-400" />}
            {phoneVerified && <Phone size={14} className="text-blue-400" />}
          </div>

          {/* Student Type & Graduation */}
          <div className="flex flex-wrap gap-1.5 mb-2">
            {studentType && (
              <span className="tag text-xs">{STUDENT_TYPE_LABELS[studentType]}</span>
            )}
            {graduationYear && (
              <span className="tag text-xs">Class of {graduationYear}</span>
            )}
            {occupation && (
              <span className="tag text-xs flex items-center gap-1">
                <Briefcase size={10} />
                {occupation}
              </span>
            )}
          </div>

          {/* Bio */}
          {bio && (
            <p className="text-slate-300 text-sm line-clamp-3 mb-3">{bio}</p>
          )}

          {/* Funding Sources */}
          {fundingSources.length > 0 && (
            <div className="mb-3">
              <p className="text-xs text-slate-500 mb-1 font-medium">Funding</p>
              <div className="flex flex-wrap gap-1">
                {fundingSources.map(f => (
                  <span key={f} className="tag tag-purple text-xs flex items-center gap-1">
                    <DollarSign size={10} />
                    {FUNDING_SOURCE_LABELS[f]}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Property They're Interested In */}
          {house && (
            <div className="mt-auto p-3 bg-purple-600/10 border border-purple-500/20 rounded-xl">
              <p className="text-xs text-slate-500 mb-1">Interested in your property</p>
              <p className="text-sm text-slate-300 flex items-center gap-1">
                <MapPin size={12} className="text-purple-400 shrink-0" />
                <span className="truncate">{houseAddress || 'Property'}</span>
              </p>
              {houseRent && (
                <p className="text-sm text-purple-300 font-medium mt-0.5">
                  ${houseRent.toLocaleString()}/mo
                </p>
              )}
            </div>
          )}
        </div>
      </motion.div>

      {/* Action Buttons */}
      <div className="absolute -bottom-20 left-1/2 -translate-x-1/2 flex items-center gap-6">
        <motion.button
          onClick={() => handleButtonSwipe('left')}
          className="w-16 h-16 rounded-full bg-dark-700 border border-dark-500 shadow-lg flex items-center justify-center text-rose-400 hover:scale-110 hover:border-rose-500/50 transition-all"
          whileTap={{ scale: 0.9 }}
        >
          <X size={28} strokeWidth={2.5} />
        </motion.button>
        <motion.button
          onClick={() => handleButtonSwipe('right')}
          className="w-16 h-16 rounded-full bg-emerald-600 shadow-lg flex items-center justify-center text-white hover:scale-110 transition-transform"
          whileTap={{ scale: 0.9 }}
        >
          <CheckCircle size={28} strokeWidth={2.5} />
        </motion.button>
      </div>
    </div>
  );
}

// ============================================================
// Main Applicants Page
// ============================================================

export default function ApplicantsPage() {
  const { setInterestMatches } = useAppStore();
  const [applicants, setApplicants] = useState<InterestMatchWithDetails[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'new' | 'approved'>('all');

  useEffect(() => {
    async function loadApplicants() {
      setIsLoading(true);
      try {
        const res = await fetch('/api/applicants');
        const data = await res.json();
        if (data.applicants) {
          setApplicants(data.applicants);
          setInterestMatches(data.applicants);
        }
      } catch (err) {
        console.error('Failed to load applicants:', err);
      } finally {
        setIsLoading(false);
      }
    }
    loadApplicants();
  }, [setInterestMatches]);

  const newApplicants = applicants.filter(a => a.stage === 'interest_expressed');
  const approvedApplicants = applicants.filter(a => a.stage !== 'interest_expressed' && a.stage !== 'declined');
  const newCount = newApplicants.length;

  const filteredApplicants = applicants.filter(a => {
    if (filter === 'new') return a.stage === 'interest_expressed';
    if (filter === 'approved') return a.stage !== 'interest_expressed' && a.stage !== 'declined';
    return true;
  });

  const handleApprove = async (interestMatchId: string) => {
    try {
      const res = await fetch('/api/applicants', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ interestMatchId, action: 'approve' }),
      });
      const data = await res.json();
      if (data.success) {
        setApplicants(prev => prev.map(a =>
          a.id === interestMatchId ? { ...a, stage: 'landlord_approved', landlordRespondedAt: new Date().toISOString() } : a
        ));
      }
    } catch (err) {
      console.error('Failed to approve:', err);
    }
  };

  const handleDecline = async (interestMatchId: string) => {
    try {
      const res = await fetch('/api/applicants', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ interestMatchId, action: 'decline' }),
      });
      const data = await res.json();
      if (data.success) {
        setApplicants(prev => prev.filter(a => a.id !== interestMatchId));
      }
    } catch (err) {
      console.error('Failed to decline:', err);
    }
  };

  // Handle swipe on the card (for new applicants)
  const handleSwipeApplicant = useCallback(async (applicant: InterestMatchWithDetails, direction: 'left' | 'right') => {
    if (direction === 'right') {
      await handleApprove(applicant.id);
    } else {
      await handleDecline(applicant.id);
    }
  }, []);

  // Current new applicant index for the swipe stack
  const [currentNewIndex, setCurrentNewIndex] = useState(0);
  const currentNewApplicant = newApplicants[currentNewIndex];

  const handleNewApplicantSwipe = useCallback(async (direction: 'left' | 'right') => {
    if (!currentNewApplicant) return;
    await handleSwipeApplicant(currentNewApplicant, direction);
    // The applicant list will update via state, which shifts the queue
  }, [currentNewApplicant, handleSwipeApplicant]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <motion.div className="w-10 h-10 border-2 border-purple-400/30 border-t-purple-400 rounded-full mx-auto"
              animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }} />
            <p className="text-slate-400 mt-4">Loading applicants...</p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1 px-4 py-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-100 mb-1" style={{ fontFamily: 'var(--font-bricolage)' }}>
            Interested Students
          </h1>
          <p className="text-sm text-slate-400">
            {newCount > 0 ? `${newCount} new` : 'No new'} student{newCount !== 1 ? 's' : ''} interested in your properties
          </p>
        </div>

        {/* Filter Tabs */}
        <div className="flex gap-2 mb-6">
          {[
            { key: 'all' as const, label: 'All' },
            { key: 'new' as const, label: `New (${newCount})` },
            { key: 'approved' as const, label: 'Approved' },
          ].map(tab => (
            <button key={tab.key} onClick={() => setFilter(tab.key)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                filter === tab.key ? 'bg-purple-600 text-white' : 'bg-dark-800 text-slate-400 hover:bg-dark-700'
              }`}>{tab.label}</button>
          ))}
        </div>

        {/* Swipe View for New Applicants */}
        {filter === 'new' ? (
          <div className="flex flex-col items-center">
            {newApplicants.length > 0 ? (
              <>
                <div className="relative w-full max-w-[380px] aspect-[3/4.5] mb-24">
                  <AnimatePresence>
                    {/* Background card */}
                    {newApplicants[1] && (
                      <motion.div className="absolute inset-0" initial={{ scale: 0.95, opacity: 0.5 }}
                        animate={{ scale: 0.95, opacity: 0.7 }} style={{ transform: 'translateY(8px)' }}>
                        <div className="card w-full h-full bg-dark-700" />
                      </motion.div>
                    )}
                    {/* Current card */}
                    {currentNewApplicant && (
                      <ApplicantSwipeCard
                        key={currentNewApplicant.id}
                        applicant={currentNewApplicant}
                        onSwipe={handleNewApplicantSwipe}
                      />
                    )}
                  </AnimatePresence>
                </div>
                <motion.p className="text-slate-500 text-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                  {newApplicants.length} new applicant{newApplicants.length !== 1 ? 's' : ''} to review
                </motion.p>
              </>
            ) : (
              <EmptyState
                icon={<UserSearch size={40} />}
                title="No new applicants"
                description="When students express interest in your properties, you can swipe to approve or decline them here."
              />
            )}
          </div>
        ) : (
          /* List View for All / Approved */
          filteredApplicants.length === 0 ? (
            <EmptyState
              icon={<UserSearch size={40} />}
              title={filter === 'approved' ? 'No approved applicants' : 'No applicants yet'}
              description="When students express interest in your properties, they will appear here. Make sure your listing is complete and active."
            />
          ) : (
            <div className="space-y-3">
              <AnimatePresence>
                {filteredApplicants.map((applicant) => {
                  const student = applicant.student as Record<string, unknown> | undefined;
                  const house = applicant.house as Record<string, unknown> | undefined;

                  return (
                    <motion.div key={applicant.id}
                      initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -100 }}
                      className="card p-4">
                      <div className="flex items-start gap-3">
                        {/* Student Avatar */}
                        <div className="w-12 h-12 rounded-full bg-purple-600/20 border border-purple-500/30 flex items-center justify-center shrink-0">
                          {student?.photos && (student.photos as string[]).length > 0 ? (
                            <img src={(student.photos as string[])[0]} alt="" className="w-full h-full rounded-full object-cover" />
                          ) : (
                            <GraduationCap size={20} className="text-purple-400" />
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <h3 className="font-semibold text-slate-100 truncate">{student?.name as string || 'Student'}</h3>
                            {student?.edu_email_verified === true && <ShieldCheck size={14} className="text-emerald-400 shrink-0" />}
                          </div>

                          <div className="flex flex-wrap gap-1 mt-1">
                            {student?.student_type ? (
                              <span className="tag text-xs">{STUDENT_TYPE_LABELS[student.student_type as StudentType]}</span>
                            ) : null}
                            {student?.graduation_year ? (
                              <span className="tag text-xs">Class of {String(student.graduation_year)}</span>
                            ) : null}
                            {student?.funding_sources && Array.isArray(student.funding_sources) && (student.funding_sources as FundingSource[]).length > 0 ? (
                              <span className="tag text-xs flex items-center gap-1">
                                <DollarSign size={10} />
                                {(student.funding_sources as FundingSource[]).map(f => FUNDING_SOURCE_LABELS[f]).join(', ')}
                              </span>
                            ) : null}
                          </div>

                          {/* Property they're interested in */}
                          {house && (
                            <p className="text-xs text-slate-500 mt-1 truncate">
                              Interested in: {house.formatted_address as string} (${(house.rent as number)?.toLocaleString()}/mo)
                            </p>
                          )}

                          {/* Stage Badge */}
                          <div className="mt-2">
                            <span className={`text-xs px-2 py-1 rounded-full ${
                              applicant.stage === 'interest_expressed' ? 'bg-amber-600/20 text-amber-300 border border-amber-500/30' :
                              applicant.stage === 'landlord_approved' ? 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/30' :
                              'bg-purple-600/20 text-purple-300 border border-purple-500/30'
                            }`}>{MATCH_STAGE_LABELS[applicant.stage]}</span>
                          </div>
                        </div>

                        {/* Actions */}
                        {applicant.stage === 'interest_expressed' ? (
                          <div className="flex gap-2 shrink-0">
                            <button onClick={() => handleDecline(applicant.id)}
                              className="w-10 h-10 rounded-full bg-dark-700 border border-dark-600 flex items-center justify-center hover:bg-red-600/20 hover:border-red-500/30 transition-all">
                              <X size={18} className="text-slate-400" />
                            </button>
                            <button onClick={() => handleApprove(applicant.id)}
                              className="w-10 h-10 rounded-full bg-purple-600 flex items-center justify-center hover:bg-purple-500 transition-all">
                              <CheckCircle size={18} className="text-white" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1 shrink-0">
                            <ChevronRight size={18} className="text-slate-500" />
                          </div>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          )
        )}
      </main>
    </div>
  );
}
