'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useAppStore } from '../../store';
import Header from '../../components/Header';
import EmptyState from '../../components/EmptyState';
import {
  MATCH_STAGE_LABELS,
  MATCH_STAGE_ORDER,
  STUDENT_TYPE_LABELS,
} from '../../types';
import type { InterestMatchWithDetails, MatchStage, StudentType } from '../../types';
import {
  MessageCircle, Heart, GraduationCap, Building2,
  Phone, Eye, FileText, CheckCircle2, ChevronRight,
  Calendar, Users,
} from 'lucide-react';

const STAGE_ICONS: Record<MatchStage, React.ReactNode> = {
  interest_expressed: <Heart size={14} />,
  landlord_approved: <CheckCircle2 size={14} />,
  call_scheduled: <Phone size={14} />,
  tour_completed: <Eye size={14} />,
  application_submitted: <FileText size={14} />,
  documents_signed: <CheckCircle2 size={14} />,
  declined: <CheckCircle2 size={14} />,
};

export default function MatchesPage() {
  const router = useRouter();
  const { currentUser, userType, setInterestMatches } = useAppStore();

  const [matches, setMatches] = useState<InterestMatchWithDetails[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadMatches() {
      setIsLoading(true);
      try {
        // Use the appropriate endpoint based on user type
        const endpoint = userType === 'landlord' ? '/api/applicants' : '/api/interest';
        const res = await fetch(endpoint);
        const data = await res.json();
        const items = data.applicants || data.interests || [];
        // Only show non-declined and beyond interest_expressed (active matches)
        const activeMatches = items.filter((m: InterestMatchWithDetails) =>
          m.stage !== 'declined' && m.stage !== 'interest_expressed'
        );
        setMatches(activeMatches);
        setInterestMatches(activeMatches);
      } catch (err) {
        console.error('Failed to load matches:', err);
      } finally {
        setIsLoading(false);
      }
    }
    loadMatches();
  }, [userType, setInterestMatches]);

  const handleAdvanceStage = async (matchId: string, newStage: MatchStage, metadata?: Record<string, unknown>) => {
    try {
      const res = await fetch('/api/matches/advance', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ interestMatchId: matchId, newStage, metadata }),
      });
      const data = await res.json();
      if (data.success) {
        setMatches(prev => prev.map(m =>
          m.id === matchId ? { ...m, ...data.interestMatch } : m
        ));
      }
    } catch (err) {
      console.error('Failed to advance stage:', err);
    }
  };

  const getStageIndex = (stage: MatchStage): number => {
    return MATCH_STAGE_ORDER.indexOf(stage);
  };

  const getNextStage = (currentStage: MatchStage): MatchStage | null => {
    const idx = getStageIndex(currentStage);
    if (idx < 0 || idx >= MATCH_STAGE_ORDER.length - 1) return null;
    return MATCH_STAGE_ORDER[idx + 1];
  };

  const getNextStageLabel = (currentStage: MatchStage): string => {
    const next = getNextStage(currentStage);
    if (!next) return '';
    const labels: Record<string, string> = {
      call_scheduled: 'Schedule a Call',
      tour_completed: 'Schedule Tour',
      application_submitted: 'Submit Application',
      documents_signed: 'Sign Lease',
    };
    return labels[next] || MATCH_STAGE_LABELS[next];
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header title="Matches" showNotifications />
        <main className="flex-1 flex items-center justify-center">
          <motion.div className="w-10 h-10 border-2 border-purple-400/30 border-t-purple-400 rounded-full"
            animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }} />
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header title="Matches" showNotifications />

      <main className="flex-1 px-4 py-6">
        {matches.length > 0 ? (
          <div className="space-y-4">
            {matches.map((match) => {
              const otherUser = userType === 'landlord' ? match.student : match.landlord;
              const otherUserRecord = otherUser as unknown as Record<string, unknown> | undefined;
              const house = match.house as unknown as Record<string, unknown> | undefined;
              const stageIdx = getStageIndex(match.stage);
              const nextStage = getNextStage(match.stage);

              return (
                <motion.div key={match.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                  className="card overflow-hidden">
                  {/* Stage Progress Bar */}
                  <div className="px-4 pt-4 pb-2">
                    <div className="flex items-center gap-1 mb-2">
                      {MATCH_STAGE_ORDER.map((stage, idx) => (
                        <div key={stage} className="flex-1 flex items-center">
                          <div className={`h-1.5 w-full rounded-full transition-all ${
                            idx <= stageIdx ? 'bg-purple-500' : 'bg-dark-700'
                          }`} />
                        </div>
                      ))}
                    </div>
                    <div className="flex items-center justify-between">
                      <span className={`text-xs px-2 py-0.5 rounded-full ${
                        match.stage === 'landlord_approved' ? 'bg-emerald-600/20 text-emerald-300' :
                        match.stage === 'documents_signed' ? 'bg-purple-600/20 text-purple-300' :
                        'bg-amber-600/20 text-amber-300'
                      }`}>
                        {STAGE_ICONS[match.stage]} {MATCH_STAGE_LABELS[match.stage]}
                      </span>
                      {match.lastMessageAt && (
                        <span className="text-xs text-slate-500">
                          Last message {new Date(match.lastMessageAt).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Match Info */}
                  <div className="px-4 py-3 flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-purple-600/20 border border-purple-500/30 flex items-center justify-center shrink-0">
                      {userType === 'landlord' ? (
                        <GraduationCap size={20} className="text-purple-400" />
                      ) : (
                        <Building2 size={20} className="text-purple-400" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-slate-100 truncate">
                        {String(otherUserRecord?.name || 'User')}
                      </h3>
                      {house && (
                        <p className="text-xs text-slate-400 truncate">
                          {String(house.formatted_address || house.formattedAddress || '')}
                          {house.rent ? ` - $${Number(house.rent).toLocaleString()}/mo` : ''}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="px-4 pb-4 flex gap-2">
                    {/* Chat button (only if approved or later) */}
                    {stageIdx >= 1 && (
                      <button onClick={() => router.push(`/chat/${match.id}`)}
                        className="btn btn-secondary flex-1 flex items-center justify-center gap-2 text-sm py-2">
                        <MessageCircle size={16} /> Message
                      </button>
                    )}

                    {/* Next stage action */}
                    {nextStage && nextStage !== 'documents_signed' && (
                      <button onClick={() => handleAdvanceStage(match.id, nextStage)}
                        className="btn btn-primary flex-1 flex items-center justify-center gap-2 text-sm py-2">
                        {getNextStageLabel(match.stage)} <ChevronRight size={16} />
                      </button>
                    )}

                    {/* Link to contract creation for final stage */}
                    {nextStage === 'documents_signed' && (
                      <button onClick={() => router.push('/contracts/create')}
                        className="btn btn-primary flex-1 flex items-center justify-center gap-2 text-sm py-2">
                        Create Lease <FileText size={16} />
                      </button>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        ) : (
          <EmptyState
            icon={<Users size={40} />}
            title="No active matches"
            description={
              userType === 'landlord'
                ? "When you approve a student's interest, they'll appear here with a structured workflow."
                : "When a landlord approves your interest, you'll see the match here with next steps."
            }
            action={{
              label: userType === 'landlord' ? 'View Applicants' : 'Browse Homes',
              href: userType === 'landlord' ? '/applicants' : '/browse',
            }}
          />
        )}
      </main>
    </div>
  );
}
