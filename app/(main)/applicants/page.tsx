'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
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
  ShieldCheck, MessageCircle, Calendar, ChevronRight,
} from 'lucide-react';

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

  const newCount = applicants.filter(a => a.stage === 'interest_expressed').length;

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

        {filteredApplicants.length === 0 ? (
          <EmptyState
            icon={<UserSearch size={40} />}
            title={filter === 'new' ? 'No new applicants' : 'No applicants yet'}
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
        )}
      </main>
    </div>
  );
}
