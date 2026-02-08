'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { useAppStore } from '../store';
import {
  STUDENT_TYPE_LABELS,
  FUNDING_SOURCE_LABELS,
  LANDLORD_PRIORITY_LABELS,
  LANDLORD_DEALBREAKER_LABELS,
  VERIFICATION_REQUIREMENT_LABELS,
  ACADEMIC_TERM_LABELS,
} from '../types';
import type {
  UserType,
  StudentType,
  FundingSource,
  LandlordPriority,
  LandlordDealbreaker,
  VerificationRequirement,
  AcademicTerm,
  School,
} from '../types';
import {
  ArrowRight, ArrowLeft, CheckCircle, GraduationCap,
  User, Phone, DollarSign, MapPin, Calendar,
  Building2, UserSearch, ShieldCheck, Briefcase, FileText,
  School as SchoolIcon, Users, Shield, Ban, Clock, Search, Plus, X,
} from 'lucide-react';
import { VerificationModal, LocationSearch } from '../components';
import type { LocationResult } from '../components/LocationSearch';

// ============================================================
// Step Definitions
// ============================================================

const USER_TYPE_STEP = [
  { id: 'user-type', title: 'Welcome to LiveMatch' },
];

const PROFILE_STEPS_GOOGLE = [
  { id: 'profile-phone', title: 'Add your phone number' },
  { id: 'profile-info', title: 'Tell us about yourself' },
];

const PROFILE_STEPS_EMAIL = [
  { id: 'profile-info', title: 'Tell us about yourself' },
];

// Student-specific onboarding
const STUDENT_STEPS = [
  { id: 'school-select', title: 'Select your school' },
  { id: 'student-details', title: 'Student details' },
  { id: 'term-dates', title: 'When do you need housing?' },
  { id: 'neighborhood', title: 'Where do you want to live?' },
  { id: 'budget-funding', title: 'Budget & funding' },
];

// Landlord-specific onboarding
const LANDLORD_STEPS = [
  { id: 'campus-select', title: 'Which campus are you near?' },
  { id: 'property-details', title: 'Property details' },
  { id: 'student-prefs', title: 'Student preferences' },
  { id: 'verification-reqs', title: 'Verification requirements' },
  { id: 'priorities-dealbreakers', title: 'Priorities & dealbreakers' },
];

export default function OnboardingPage() {
  const router = useRouter();
  const { data: session, update: updateSession } = useSession();
  const {
    completeOnboarding, setUser, setUserType, setSchools,
    userType: storedUserType, schools: storedSchools,
  } = useAppStore();

  const isGoogleUser = session?.user?.provider === 'google';

  // ============================================================
  // State
  // ============================================================

  // User type
  const [selectedUserType, setSelectedUserType] = useState<UserType | null>(storedUserType);

  // Profile
  const [phone, setPhone] = useState('');
  const [age, setAge] = useState('');
  const [bio, setBio] = useState('');
  const [occupation, setOccupation] = useState('');

  // Schools data (still fetched for landlord campus-select & downstream term/neighborhood data)
  const [schools, setLocalSchools] = useState<School[]>(storedSchools || []);
  const [schoolsLoading, setSchoolsLoading] = useState(false);

  // School search (live search for student onboarding)
  interface SchoolSearchResult {
    name: string;
    state: string;
    domain: string;
  }
  const [schoolSearchResults, setSchoolSearchResults] = useState<SchoolSearchResult[]>([]);
  const [schoolSearchLoading, setSchoolSearchLoading] = useState(false);
  const searchTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Student-specific state
  const [selectedSchoolId, setSelectedSchoolId] = useState('');
  const [schoolSearch, setSchoolSearch] = useState('');
  const [selectedSchoolName, setSelectedSchoolName] = useState('');
  const [studentType, setStudentType] = useState<StudentType>('undergraduate');
  const [graduationYear, setGraduationYear] = useState(new Date().getFullYear() + 2);
  const [eduEmail, setEduEmail] = useState('');
  const [selectedTerms, setSelectedTerms] = useState<{ term: AcademicTerm; year: number }[]>([]);
  const [leaseDurationMonths, setLeaseDurationMonths] = useState(12);
  const [selectedNeighborhoods, setSelectedNeighborhoods] = useState<string[]>([]);
  const [availableNeighborhoods, setAvailableNeighborhoods] = useState<string[]>([]);
  const [neighborhoodsLoading, setNeighborhoodsLoading] = useState(false);
  const [locationRadius, setLocationRadius] = useState(5);
  const [budgetMin, setBudgetMin] = useState(800);
  const [budgetMax, setBudgetMax] = useState(2500);
  const [fundingSources, setFundingSources] = useState<FundingSource[]>([]);

  // Landlord-specific state
  const [selectedCampusIds, setSelectedCampusIds] = useState<string[]>([]);
  const [selectedCampusNames, setSelectedCampusNames] = useState<string[]>([]);
  const [campusSearch, setCampusSearch] = useState('');
  const [campusSearchResults, setCampusSearchResults] = useState<SchoolSearchResult[]>([]);
  const [campusSearchLoading, setCampusSearchLoading] = useState(false);
  const campusSearchTimerRef = useRef<NodeJS.Timeout | null>(null);
  const [propertyAddress, setPropertyAddress] = useState('');
  const [propertyLatitude, setPropertyLatitude] = useState<number | null>(null);
  const [propertyLongitude, setPropertyLongitude] = useState<number | null>(null);
  const [preferredStudentTypes, setPreferredStudentTypes] = useState<StudentType[]>([]);
  const [minLeaseMonths, setMinLeaseMonths] = useState(6);
  const [maxLeaseMonths, setMaxLeaseMonths] = useState(12);
  const [verificationReqs, setVerificationReqs] = useState<VerificationRequirement[]>([]);
  const [landlordPriorities, setLandlordPriorities] = useState<LandlordPriority[]>([]);
  const [landlordDealbreakers, setLandlordDealbreakers] = useState<LandlordDealbreaker[]>([]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showVerification, setShowVerification] = useState(false);
  const [phoneVerified, setPhoneVerified] = useState(false);

  const isCompletingLocallyRef = useRef(false);

  // ============================================================
  // Steps calculation
  // ============================================================

  const PROFILE_STEPS = isGoogleUser ? PROFILE_STEPS_GOOGLE : PROFILE_STEPS_EMAIL;

  const getSteps = useCallback(() => {
    const baseSteps = [...USER_TYPE_STEP, ...PROFILE_STEPS];
    if (selectedUserType === 'landlord') {
      return [...baseSteps, ...LANDLORD_STEPS];
    }
    return [...baseSteps, ...STUDENT_STEPS];
  }, [selectedUserType, PROFILE_STEPS]);

  const ALL_STEPS = getSteps();
  const [step, setStep] = useState(0);
  const currentStep = ALL_STEPS[step];
  const isLastStep = step === ALL_STEPS.length - 1;
  const progress = ((step + 1) / ALL_STEPS.length) * 100;

  // ============================================================
  // Effects
  // ============================================================

  // Redirect if already onboarded
  useEffect(() => {
    if (session?.user?.onboardingComplete && !isCompletingLocallyRef.current) {
      completeOnboarding();
      const sessionUserType = session.user.userType;
      if (sessionUserType) setUserType(sessionUserType);
      if (sessionUserType === 'landlord') {
        router.push('/applicants');
      } else {
        router.push('/browse');
      }
    }
  }, [session, completeOnboarding, router, setUserType]);

  // Fetch schools
  useEffect(() => {
    async function fetchSchools() {
      if (schools.length > 0) return;
      setSchoolsLoading(true);
      try {
        const res = await fetch('/api/schools');
        const data = await res.json();
        if (data.schools) {
          const mapped = data.schools.map((s: Record<string, unknown>) => ({
            id: s.id,
            name: s.name,
            fullName: s.full_name,
            city: s.city,
            state: s.state,
            latitude: s.latitude,
            longitude: s.longitude,
            defaultNeighborhoods: s.default_neighborhoods || [],
            academicTerms: s.academic_terms || {},
            isActive: s.is_active,
          })) as School[];
          setLocalSchools(mapped);
          setSchools(mapped);
        }
      } catch (err) {
        console.error('Failed to fetch schools:', err);
      } finally {
        setSchoolsLoading(false);
      }
    }
    fetchSchools();
  }, []);

  // Debounced school search
  const searchSchools = useCallback((query: string) => {
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    if (query.trim().length < 2) {
      setSchoolSearchResults([]);
      setSchoolSearchLoading(false);
      return;
    }
    setSchoolSearchLoading(true);
    searchTimerRef.current = setTimeout(async () => {
      try {
        const res = await fetch(`/api/schools/search?q=${encodeURIComponent(query.trim())}`);
        const data = await res.json();
        setSchoolSearchResults(data.results || []);
      } catch (err) {
        console.error('School search failed:', err);
        setSchoolSearchResults([]);
      } finally {
        setSchoolSearchLoading(false);
      }
    }, 300);
  }, []);

  // Cleanup search timer
  useEffect(() => {
    return () => {
      if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    };
  }, []);

  // Fetch neighborhoods when a school is selected
  useEffect(() => {
    if (!selectedSchoolName) {
      setAvailableNeighborhoods([]);
      return;
    }

    // If it's a DB school with default neighborhoods, use those
    const dbSchool = schools.find(s => s.name === selectedSchoolName || s.fullName === selectedSchoolName);
    if (dbSchool && dbSchool.defaultNeighborhoods.length > 0) {
      setAvailableNeighborhoods(dbSchool.defaultNeighborhoods);
      return;
    }

    // Otherwise, fetch neighborhoods dynamically
    let cancelled = false;
    async function fetchNeighborhoods() {
      setNeighborhoodsLoading(true);
      try {
        const res = await fetch(`/api/neighborhoods?school=${encodeURIComponent(selectedSchoolName)}`);
        const data = await res.json();
        if (!cancelled) {
          setAvailableNeighborhoods(data.neighborhoods || []);
        }
      } catch (err) {
        console.error('Failed to fetch neighborhoods:', err);
        if (!cancelled) setAvailableNeighborhoods([]);
      } finally {
        if (!cancelled) setNeighborhoodsLoading(false);
      }
    }
    fetchNeighborhoods();

    return () => { cancelled = true; };
  }, [selectedSchoolName, schools]);

  // Debounced campus search (landlord)
  const searchCampuses = useCallback((query: string) => {
    if (campusSearchTimerRef.current) clearTimeout(campusSearchTimerRef.current);
    if (query.trim().length < 2) {
      setCampusSearchResults([]);
      setCampusSearchLoading(false);
      return;
    }
    setCampusSearchLoading(true);
    campusSearchTimerRef.current = setTimeout(async () => {
      try {
        const res = await fetch(`/api/schools/search?q=${encodeURIComponent(query.trim())}`);
        const data = await res.json();
        setCampusSearchResults(data.results || []);
      } catch (err) {
        console.error('Campus search failed:', err);
        setCampusSearchResults([]);
      } finally {
        setCampusSearchLoading(false);
      }
    }, 300);
  }, []);

  useEffect(() => {
    return () => {
      if (campusSearchTimerRef.current) clearTimeout(campusSearchTimerRef.current);
    };
  }, []);

  // ============================================================
  // Helpers
  // ============================================================

  const selectedSchool = schools.find(s => s.id === selectedSchoolId);

  // Generate generic academic terms for schools not in the DB
  const getGenericAcademicTerms = (): Record<string, Record<string, { start: string; end: string }>> => {
    const now = new Date();
    const currentYear = now.getFullYear();
    const terms: Record<string, Record<string, { start: string; end: string }>> = {};
    for (let y = currentYear; y <= currentYear + 1; y++) {
      terms[String(y)] = {
        fall: { start: `${y}-08-25`, end: `${y}-12-15` },
        winter: { start: `${y}-01-05`, end: `${y}-03-20` },
        spring: { start: `${y}-03-25`, end: `${y}-06-10` },
        summer: { start: `${y}-06-15`, end: `${y}-08-20` },
      };
    }
    return terms;
  };

  // Use DB terms if available, otherwise generic ones
  const activeAcademicTerms = selectedSchool?.academicTerms && Object.keys(selectedSchool.academicTerms).length > 0
    ? selectedSchool.academicTerms
    : getGenericAcademicTerms();

  const formatPhoneNumber = (value: string) => {
    const digits = value.replace(/\D/g, '');
    if (digits.length <= 3) return digits;
    if (digits.length <= 6) return `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
    return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6, 10)}`;
  };

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPhone(formatPhoneNumber(e.target.value));
  };

  const toggleArrayItem = <T,>(array: T[], item: T): T[] => {
    return array.includes(item)
      ? array.filter(i => i !== item)
      : [...array, item];
  };

  const toggleTerm = (term: AcademicTerm, year: number) => {
    const exists = selectedTerms.find(t => t.term === term && t.year === year);
    if (exists) {
      setSelectedTerms(selectedTerms.filter(t => !(t.term === term && t.year === year)));
    } else {
      setSelectedTerms([...selectedTerms, { term, year }]);
    }
  };

  // Calculate academic term date range from selected terms
  const getTermDateRange = () => {
    if (selectedTerms.length === 0) return { start: '', end: '' };
    const sorted = [...selectedTerms].sort((a, b) => {
      if (a.year !== b.year) return a.year - b.year;
      const order: AcademicTerm[] = ['winter', 'spring', 'summer', 'fall'];
      return order.indexOf(a.term) - order.indexOf(b.term);
    });
    const firstTerm = sorted[0];
    const lastTerm = sorted[sorted.length - 1];
    const terms = activeAcademicTerms;
    const startDate = terms?.[String(firstTerm.year)]?.[firstTerm.term]?.start || '';
    const endDate = terms?.[String(lastTerm.year)]?.[lastTerm.term]?.end || '';
    return { start: startDate, end: endDate };
  };

  // ============================================================
  // Validation
  // ============================================================

  const canProceed = () => {
    if (!currentStep) return false;
    switch (currentStep.id) {
      case 'user-type': return selectedUserType !== null;
      case 'profile-phone': return phone.replace(/\D/g, '').length === 10;
      case 'profile-info': return age !== '' && parseInt(age) >= 18 && parseInt(age) <= 120;
      case 'school-select': return selectedSchoolName.trim().length >= 2;
      case 'student-details': return studentType !== null && graduationYear >= new Date().getFullYear();
      case 'term-dates': return selectedTerms.length > 0;
      case 'neighborhood': return true; // neighborhoods are optional
      case 'budget-funding': return budgetMin > 0 && budgetMax > budgetMin && fundingSources.length > 0;
      case 'campus-select': return selectedCampusNames.length > 0;
      case 'property-details': return propertyAddress.trim().length > 0;
      case 'student-prefs': return preferredStudentTypes.length > 0;
      case 'verification-reqs': return true; // optional
      case 'priorities-dealbreakers': return landlordPriorities.length > 0;
      default: return true;
    }
  };

  // ============================================================
  // Submit
  // ============================================================

  const handleCompleteOnboarding = async () => {
    setIsSubmitting(true);
    try {
      const profileData: Record<string, unknown> = {
        userType: selectedUserType,
        age: age ? parseInt(age) : undefined,
        bio: bio || undefined,
        occupation: occupation || undefined,
      };

      if (isGoogleUser && phone) {
        profileData.phone = phone.replace(/\D/g, '');
      }

      if (selectedUserType === 'tenant') {
        const termRange = getTermDateRange();
        // If the selected school matches a DB school, use its ID; otherwise send the name
        const dbSchool = schools.find(s => s.name === selectedSchoolName || s.fullName === selectedSchoolName);
        if (dbSchool) {
          profileData.schoolId = dbSchool.id;
        } else {
          profileData.customSchoolName = selectedSchoolName;
        }
        profileData.studentType = studentType;
        profileData.graduationYear = graduationYear;
        profileData.eduEmail = eduEmail || undefined;
        profileData.fundingSources = fundingSources;
        profileData.academicTermStart = termRange.start || undefined;
        profileData.academicTermEnd = termRange.end || undefined;
        profileData.leaseDurationMonths = leaseDurationMonths;
        profileData.budgetMin = budgetMin;
        profileData.budgetMax = budgetMax;
        profileData.locationRadius = locationRadius;
        profileData.preferredNeighborhoods = selectedNeighborhoods;
      }

      if (selectedUserType === 'landlord') {
        profileData.propertyAddress = propertyAddress;
        // Map campus names to DB IDs where possible, otherwise send names
        const campusDbIds = selectedCampusNames
          .map(name => schools.find(s => s.name === name || s.fullName === name)?.id)
          .filter(Boolean);
        profileData.targetSchoolIds = campusDbIds.length > 0 ? campusDbIds : undefined;
        profileData.targetCampusNames = selectedCampusNames;
        profileData.preferredStudentTypes = preferredStudentTypes;
        profileData.verificationRequirements = verificationReqs;
        profileData.landlordPriorities = landlordPriorities;
        profileData.landlordDealbreakers = landlordDealbreakers;
        profileData.minLeaseMonths = minLeaseMonths;
        profileData.maxLeaseMonths = maxLeaseMonths;
      }

      await fetch('/api/user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profileData),
      });

      // If landlord, also create the initial property listing
      if (selectedUserType === 'landlord' && propertyAddress) {
        try {
          await fetch('/api/houses', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              formatted_address: propertyAddress,
              latitude: propertyLatitude,
              longitude: propertyLongitude,
              rent: 0, // Landlord can update later
              bedrooms: 1,
              bathrooms: 1,
              property_type: 'apartment',
              available_date: new Date().toISOString().split('T')[0],
              min_lease_months: minLeaseMonths,
              max_lease_months: maxLeaseMonths,
              student_types_accepted: preferredStudentTypes,
              verification_required: verificationReqs,
              landlord_dealbreakers: landlordDealbreakers,
              from_onboarding: true,
            }),
          });
        } catch (err) {
          console.error('Failed to create initial property:', err);
        }
      }

      if (selectedUserType) setUserType(selectedUserType);
      completeOnboarding();
      isCompletingLocallyRef.current = true;
      await updateSession();

      if (selectedUserType === 'landlord') {
        window.location.href = '/applicants';
      } else {
        window.location.href = '/browse';
      }
    } catch (error) {
      console.error('Error completing onboarding:', error);
      if (selectedUserType) setUserType(selectedUserType);
      completeOnboarding();
      window.location.href = selectedUserType === 'landlord' ? '/applicants' : '/browse';
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleNext = async () => {
    if (isLastStep) {
      await handleCompleteOnboarding();
    } else {
      setStep(step + 1);
    }
  };

  const handleBack = () => {
    if (step > 0) setStep(step - 1);
  };

  // ============================================================
  // Render
  // ============================================================

  return (
    <div className="min-h-screen flex flex-col px-6 py-8 bg-gradient-radial pattern-grid relative">
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-purple-600/10 rounded-full blur-[120px] pointer-events-none" />

      {/* Progress Bar */}
      <div className="mb-6 relative z-10">
        <div className="flex items-center justify-between text-sm mb-2">
          <span className="text-slate-400">Step {step + 1} of {ALL_STEPS.length}</span>
          <span className="text-purple-400 font-medium">{Math.round(progress)}%</span>
        </div>
        <div className="h-2 bg-dark-700 rounded-full overflow-hidden border border-dark-600">
          <motion.div
            className="h-full bg-gradient-to-r from-purple-600 to-purple-400 rounded-full"
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={{ type: 'spring', stiffness: 100 }}
          />
        </div>
      </div>

      {/* Header */}
      <div className="flex items-center gap-3 mb-6 relative z-10">
        {step > 0 && (
          <button onClick={handleBack} className="w-10 h-10 rounded-full hover:bg-dark-700 flex items-center justify-center transition-colors">
            <ArrowLeft size={20} className="text-slate-200" />
          </button>
        )}
        <h1 className="text-2xl font-bold text-slate-100 flex-1" style={{ fontFamily: 'var(--font-bricolage)' }}>
          {currentStep?.title}
        </h1>
      </div>

      {/* Step Content */}
      <div className="flex-1 overflow-y-auto relative z-10">
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
          >
            {/* ============ USER TYPE ============ */}
            {currentStep?.id === 'user-type' && (
              <div className="space-y-3">
                <div className="text-center mb-6">
                  <p className="text-slate-400">Off-campus housing built around your campus life</p>
                </div>
                {[
                  { value: 'tenant' as UserType, icon: <GraduationCap size={24} />, title: 'I\'m a student', desc: 'Find housing near your campus' },
                  { value: 'landlord' as UserType, icon: <Building2 size={24} />, title: 'I own property near campus', desc: 'Find verified student renters' },
                ].map((option) => (
                  <button key={option.value} onClick={() => setSelectedUserType(option.value)}
                    className={`w-full flex items-center gap-4 p-4 rounded-2xl border-2 transition-all text-left ${
                      selectedUserType === option.value ? 'border-purple-500 bg-purple-600/10' : 'border-dark-600 bg-dark-800/50 hover:border-dark-500'
                    }`}>
                    <div className={`w-14 h-14 rounded-xl flex items-center justify-center ${
                      selectedUserType === option.value ? 'bg-purple-600 text-white' : 'bg-dark-700 text-slate-400'
                    }`}>{option.icon}</div>
                    <div className="flex-1">
                      <p className="font-semibold text-slate-100">{option.title}</p>
                      <p className="text-sm text-slate-400">{option.desc}</p>
                    </div>
                    {selectedUserType === option.value && <CheckCircle className="text-purple-400" size={24} />}
                  </button>
                ))}
              </div>
            )}

            {/* ============ PROFILE PHONE (Google only) ============ */}
            {currentStep?.id === 'profile-phone' && (
              <div className="space-y-6">
                <div className="text-center mb-8">
                  <div className="w-20 h-20 rounded-full bg-purple-600/20 border border-purple-500/30 flex items-center justify-center mx-auto mb-4">
                    <Phone className="text-purple-400" size={32} />
                  </div>
                  <p className="text-slate-400">We need your phone number to verify your identity</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Phone Number</label>
                  <div className="flex gap-3">
                    <input type="tel" value={phone} onChange={handlePhoneChange} placeholder="(555) 555-5555" className="input text-lg flex-1" />
                    {phone.replace(/\D/g, '').length === 10 && (
                      <button type="button" onClick={() => setShowVerification(true)}
                        className={`btn ${phoneVerified ? 'bg-emerald-600 text-white' : 'btn-secondary'} whitespace-nowrap`}
                        disabled={phoneVerified}>
                        {phoneVerified ? (<><CheckCircle size={18} /> Verified</>) : (<><ShieldCheck size={18} /> Verify</>)}
                      </button>
                    )}
                  </div>
                  {phoneVerified && (
                    <p className="text-xs text-emerald-400 mt-2 flex items-center gap-1"><CheckCircle size={12} /> Your phone number has been verified</p>
                  )}
                </div>
              </div>
            )}

            {/* ============ PROFILE INFO ============ */}
            {currentStep?.id === 'profile-info' && (
              <div className="space-y-6">
                <div className="text-center mb-6">
                  <div className="w-20 h-20 rounded-full bg-purple-600/20 border border-purple-500/30 flex items-center justify-center mx-auto mb-4">
                    <User className="text-purple-400" size={32} />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2"><Calendar size={14} className="inline mr-1" /> Age *</label>
                  <input type="number" value={age} onChange={(e) => setAge(e.target.value)} placeholder="Your age" min="18" max="120" className="input" required />
                  <p className="text-xs text-slate-500 mt-1">Must be 18 or older</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2"><Briefcase size={14} className="inline mr-1" /> Occupation</label>
                  <input type="text" value={occupation} onChange={(e) => setOccupation(e.target.value)} placeholder="e.g., Student, Research Assistant" className="input" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2"><FileText size={14} className="inline mr-1" /> Bio</label>
                  <textarea value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Tell us a bit about yourself..." rows={3} maxLength={500} className="input resize-none" />
                  <p className="text-xs text-slate-500 mt-1">{bio.length}/500</p>
                </div>
              </div>
            )}

            {/* ============ STUDENT: SCHOOL SELECT ============ */}
            {currentStep?.id === 'school-select' && (
              <div className="space-y-3">
                <div className="text-center mb-6">
                  <div className="w-20 h-20 rounded-full bg-purple-600/20 border border-purple-500/30 flex items-center justify-center mx-auto mb-4">
                    <GraduationCap className="text-purple-400" size={32} />
                  </div>
                  <p className="text-slate-400">Search for your school</p>
                </div>

                {/* Search Bar */}
                <div className="relative mb-2">
                  <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input
                    type="text"
                    value={schoolSearch}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSchoolSearch(val);
                      setSelectedSchoolName('');
                      setSelectedSchoolId('');
                      searchSchools(val);
                    }}
                    placeholder="Type your school name..."
                    className="input pl-11 pr-10"
                    autoFocus
                  />
                  {schoolSearch && (
                    <button
                      onClick={() => {
                        setSchoolSearch('');
                        setSelectedSchoolName('');
                        setSelectedSchoolId('');
                        setSchoolSearchResults([]);
                      }}
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full hover:bg-dark-600 flex items-center justify-center transition-colors"
                    >
                      <X size={14} className="text-slate-400" />
                    </button>
                  )}
                </div>

                {/* Selected school confirmation */}
                {selectedSchoolName && (
                  <motion.div
                    className="flex items-center gap-3 p-4 rounded-2xl bg-purple-600/10 border-2 border-purple-500"
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                  >
                    <div className="w-12 h-12 rounded-xl bg-purple-600 flex items-center justify-center">
                      <GraduationCap size={22} className="text-white" />
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold text-slate-100">{selectedSchoolName}</p>
                      <p className="text-xs text-purple-400">Selected</p>
                    </div>
                    <CheckCircle className="text-purple-400" size={24} />
                  </motion.div>
                )}

                {/* Loading spinner */}
                {schoolSearchLoading && (
                  <div className="flex items-center justify-center gap-3 py-6">
                    <motion.div className="w-5 h-5 border-2 border-purple-400/30 border-t-purple-400 rounded-full"
                      animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }} />
                    <p className="text-slate-500 text-sm">Searching...</p>
                  </div>
                )}

                {/* Search Results */}
                {!schoolSearchLoading && !selectedSchoolName && schoolSearchResults.length > 0 && (
                  <div className="space-y-2">
                    {schoolSearchResults.map((result, i) => (
                      <button key={`${result.name}-${i}`} onClick={() => {
                        setSelectedSchoolName(result.name);
                        setSchoolSearch(result.name);
                        setSchoolSearchResults([]);
                      }}
                        className="w-full flex items-center gap-4 p-4 rounded-2xl border-2 border-dark-600 bg-dark-800/50 hover:border-purple-500/50 hover:bg-purple-600/5 transition-all text-left"
                      >
                        <div className="w-12 h-12 rounded-xl bg-dark-700 text-slate-400 flex items-center justify-center">
                          <GraduationCap size={20} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-slate-100 truncate">{result.name}</p>
                          {result.state && (
                            <p className="text-xs text-slate-500">{result.state}</p>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {/* Empty state after search */}
                {!schoolSearchLoading && !selectedSchoolName && schoolSearch.trim().length >= 2 && schoolSearchResults.length === 0 && (
                  <div className="text-center py-8">
                    <p className="text-slate-500 text-sm mb-4">No schools found for &ldquo;{schoolSearch.trim()}&rdquo;</p>
                    <button
                      onClick={() => {
                        setSelectedSchoolName(schoolSearch.trim());
                      }}
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border-2 border-dashed border-dark-500 bg-dark-800/30 hover:border-purple-500/50 transition-all text-sm font-medium text-slate-300 hover:text-slate-100"
                    >
                      <Plus size={16} /> Use &ldquo;{schoolSearch.trim()}&rdquo; as my school
                    </button>
                  </div>
                )}

                {/* Initial empty state */}
                {!selectedSchoolName && schoolSearch.trim().length < 2 && (
                  <div className="text-center py-8">
                    <p className="text-slate-500 text-sm">Start typing to find your university or college</p>
                  </div>
                )}
              </div>
            )}

            {/* ============ STUDENT: STUDENT DETAILS ============ */}
            {currentStep?.id === 'student-details' && (
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-3">I am a...</label>
                  <div className="grid grid-cols-2 gap-2">
                    {(Object.entries(STUDENT_TYPE_LABELS) as [StudentType, string][]).map(([key, label]) => (
                      <button key={key} onClick={() => setStudentType(key)}
                        className={`p-3 rounded-xl border-2 transition-all text-sm font-medium ${
                          studentType === key ? 'border-purple-500 bg-purple-600/10 text-purple-300' : 'border-dark-600 bg-dark-800/50 text-slate-400 hover:border-dark-500'
                        }`}>{label}</button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Expected graduation year</label>
                  <select value={graduationYear} onChange={(e) => setGraduationYear(parseInt(e.target.value))} className="input">
                    {Array.from({ length: 8 }, (_, i) => new Date().getFullYear() + i).map(year => (
                      <option key={year} value={year}>{year}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">.edu email (optional, for verification)</label>
                  <input type="email" value={eduEmail} onChange={(e) => setEduEmail(e.target.value)}
                    placeholder={selectedSchool ? `you@${selectedSchool.name.toLowerCase()}.edu` : 'you@school.edu'}
                    className="input" />
                  <p className="text-xs text-slate-500 mt-1">Verified .edu email unlocks more daily swipes</p>
                </div>
              </div>
            )}

            {/* ============ STUDENT: TERM DATES ============ */}
            {currentStep?.id === 'term-dates' && (
              <div className="space-y-6">
                <div className="text-center mb-4">
                  <div className="w-20 h-20 rounded-full bg-purple-600/20 border border-purple-500/30 flex items-center justify-center mx-auto mb-4">
                    <Calendar className="text-purple-400" size={32} />
                  </div>
                  <p className="text-slate-400">Select the terms you need housing for</p>
                </div>
                <div className="space-y-4">
                  {Object.entries(activeAcademicTerms).map(([year, terms]) => (
                    <div key={year}>
                      <h3 className="text-sm font-medium text-slate-300 mb-2">{year}-{parseInt(year) + 1}</h3>
                      <div className="grid grid-cols-2 gap-2">
                        {Object.entries(terms).map(([term, dates]) => {
                          const isSelected = selectedTerms.some(t => t.term === term as AcademicTerm && t.year === parseInt(year));
                          return (
                            <button key={`${year}-${term}`} onClick={() => toggleTerm(term as AcademicTerm, parseInt(year))}
                              className={`p-3 rounded-xl border-2 transition-all text-left ${
                                isSelected ? 'border-purple-500 bg-purple-600/10' : 'border-dark-600 bg-dark-800/50 hover:border-dark-500'
                              }`}>
                              <p className={`text-sm font-medium ${isSelected ? 'text-purple-300' : 'text-slate-300'}`}>
                                {ACADEMIC_TERM_LABELS[term as AcademicTerm]} {year}
                              </p>
                              <p className="text-xs text-slate-500">
                                {new Date(dates.start + 'T00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - {new Date(dates.end + 'T00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                              </p>
                              {isSelected && <CheckCircle size={14} className="text-purple-400 mt-1" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Preferred lease length</label>
                  <div className="flex flex-wrap gap-2">
                    {[3, 6, 9, 10, 12, 18, 24, 36].map(months => (
                      <button key={months} onClick={() => setLeaseDurationMonths(months)}
                        className={`px-4 py-2 rounded-xl border-2 text-sm font-medium transition-all ${
                          leaseDurationMonths === months ? 'border-purple-500 bg-purple-600/10 text-purple-300' : 'border-dark-600 bg-dark-800/50 text-slate-400 hover:border-dark-500'
                        }`}>{months} mo</button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* ============ STUDENT: NEIGHBORHOOD ============ */}
            {currentStep?.id === 'neighborhood' && (
              <div className="space-y-6">
                <div className="text-center mb-4">
                  <div className="w-20 h-20 rounded-full bg-purple-600/20 border border-purple-500/30 flex items-center justify-center mx-auto mb-4">
                    <MapPin className="text-purple-400" size={32} />
                  </div>
                  <p className="text-slate-400">Select neighborhoods near {selectedSchoolName || 'campus'}</p>
                </div>
                {neighborhoodsLoading ? (
                  <div className="flex items-center justify-center gap-3 py-8">
                    <motion.div className="w-5 h-5 border-2 border-purple-400/30 border-t-purple-400 rounded-full"
                      animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }} />
                    <p className="text-slate-500 text-sm">Finding neighborhoods near your school...</p>
                  </div>
                ) : availableNeighborhoods.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {availableNeighborhoods.map(hood => (
                      <button key={hood} onClick={() => setSelectedNeighborhoods(toggleArrayItem(selectedNeighborhoods, hood))}
                        className={`px-4 py-2 rounded-full border-2 text-sm font-medium transition-all ${
                          selectedNeighborhoods.includes(hood) ? 'border-purple-500 bg-purple-600/10 text-purple-300' : 'border-dark-600 bg-dark-800/50 text-slate-400 hover:border-dark-500'
                        }`}>
                        {selectedNeighborhoods.includes(hood) && <CheckCircle size={12} className="inline mr-1" />}
                        {hood}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-4">
                    <p className="text-slate-500 text-sm">No neighborhoods found — you can skip this step or adjust the distance below</p>
                  </div>
                )}
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Max distance from campus: {locationRadius} mi</label>
                  <input type="range" min="1" max="20" step="1" value={locationRadius}
                    onChange={(e) => setLocationRadius(parseInt(e.target.value))} className="w-full" />
                  <div className="flex justify-between text-xs text-slate-500 mt-1">
                    <span>1 mi</span><span>20 mi</span>
                  </div>
                </div>
              </div>
            )}

            {/* ============ STUDENT: BUDGET & FUNDING ============ */}
            {currentStep?.id === 'budget-funding' && (
              <div className="space-y-8">
                <div className="text-center">
                  <DollarSign className="mx-auto text-purple-400 mb-2" size={24} />
                  <p className="text-3xl font-bold text-slate-100" style={{ fontFamily: 'var(--font-bricolage)' }}>
                    ${budgetMin.toLocaleString()} - ${budgetMax.toLocaleString()}
                  </p>
                  <p className="text-slate-400">per month</p>
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">Min Budget</label>
                    <input type="range" min="300" max="5000" step="50" value={budgetMin}
                      onChange={(e) => { const v = parseInt(e.target.value); setBudgetMin(v); if (v > budgetMax) setBudgetMax(v); }}
                      className="w-full" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">Max Budget</label>
                    <input type="range" min="300" max="8000" step="50" value={budgetMax}
                      onChange={(e) => { const v = parseInt(e.target.value); setBudgetMax(v); if (v < budgetMin) setBudgetMin(v); }}
                      className="w-full" />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-3">Who&apos;s paying? *</label>
                  <div className="flex flex-wrap gap-2">
                    {(Object.entries(FUNDING_SOURCE_LABELS) as [FundingSource, string][]).map(([key, label]) => (
                      <button key={key} onClick={() => setFundingSources(toggleArrayItem(fundingSources, key))}
                        className={`px-4 py-2 rounded-full border-2 text-sm font-medium transition-all ${
                          fundingSources.includes(key) ? 'border-purple-500 bg-purple-600/10 text-purple-300' : 'border-dark-600 bg-dark-800/50 text-slate-400 hover:border-dark-500'
                        }`}>
                        {fundingSources.includes(key) && <CheckCircle size={12} className="inline mr-1" />}
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* ============ LANDLORD: CAMPUS SELECT ============ */}
            {currentStep?.id === 'campus-select' && (
              <div className="space-y-3">
                <div className="text-center mb-6">
                  <div className="w-20 h-20 rounded-full bg-purple-600/20 border border-purple-500/30 flex items-center justify-center mx-auto mb-4">
                    <SchoolIcon className="text-purple-400" size={32} />
                  </div>
                  <p className="text-slate-400">Search for nearby campuses</p>
                </div>

                {/* Search Bar */}
                <div className="relative mb-2">
                  <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input
                    type="text"
                    value={campusSearch}
                    onChange={(e) => {
                      setCampusSearch(e.target.value);
                      searchCampuses(e.target.value);
                    }}
                    placeholder="Type a school name..."
                    className="input pl-11 pr-10"
                    autoFocus
                  />
                  {campusSearch && (
                    <button
                      onClick={() => { setCampusSearch(''); setCampusSearchResults([]); }}
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full hover:bg-dark-600 flex items-center justify-center transition-colors"
                    >
                      <X size={14} className="text-slate-400" />
                    </button>
                  )}
                </div>

                {/* Selected campuses */}
                {selectedCampusNames.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-2">
                    {selectedCampusNames.map(name => (
                      <span key={name} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-purple-600/20 border border-purple-500/30 text-sm text-purple-300">
                        {name}
                        <button onClick={() => setSelectedCampusNames(selectedCampusNames.filter(n => n !== name))}
                          className="hover:text-white transition-colors">
                          <X size={14} />
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                {/* Loading */}
                {campusSearchLoading && (
                  <div className="flex items-center justify-center gap-3 py-6">
                    <motion.div className="w-5 h-5 border-2 border-purple-400/30 border-t-purple-400 rounded-full"
                      animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }} />
                    <p className="text-slate-500 text-sm">Searching...</p>
                  </div>
                )}

                {/* Search Results */}
                {!campusSearchLoading && campusSearchResults.length > 0 && (
                  <div className="space-y-2">
                    {campusSearchResults
                      .filter(r => !selectedCampusNames.includes(r.name))
                      .map((result, i) => (
                      <button key={`${result.name}-${i}`} onClick={() => {
                        setSelectedCampusNames([...selectedCampusNames, result.name]);
                        setCampusSearch('');
                        setCampusSearchResults([]);
                      }}
                        className="w-full flex items-center gap-4 p-4 rounded-2xl border-2 border-dark-600 bg-dark-800/50 hover:border-purple-500/50 hover:bg-purple-600/5 transition-all text-left"
                      >
                        <div className="w-12 h-12 rounded-xl bg-dark-700 text-slate-400 flex items-center justify-center">
                          <GraduationCap size={20} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-slate-100 truncate">{result.name}</p>
                          {result.state && <p className="text-xs text-slate-500">{result.state}</p>}
                        </div>
                        <Plus size={18} className="text-slate-500" />
                      </button>
                    ))}
                  </div>
                )}

                {/* Empty hint */}
                {!campusSearchLoading && campusSearch.trim().length < 2 && selectedCampusNames.length === 0 && (
                  <div className="text-center py-6">
                    <p className="text-slate-500 text-sm">Start typing to find campuses near your property</p>
                  </div>
                )}

                {/* No results + add custom */}
                {!campusSearchLoading && campusSearch.trim().length >= 2 && campusSearchResults.filter(r => !selectedCampusNames.includes(r.name)).length === 0 && (
                  <div className="text-center py-6">
                    <p className="text-slate-500 text-sm mb-3">No results for &ldquo;{campusSearch.trim()}&rdquo;</p>
                    <button onClick={() => {
                      if (!selectedCampusNames.includes(campusSearch.trim())) {
                        setSelectedCampusNames([...selectedCampusNames, campusSearch.trim()]);
                      }
                      setCampusSearch('');
                      setCampusSearchResults([]);
                    }}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border-2 border-dashed border-dark-500 bg-dark-800/30 hover:border-purple-500/50 transition-all text-sm text-slate-300"
                    >
                      <Plus size={16} /> Add &ldquo;{campusSearch.trim()}&rdquo;
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* ============ LANDLORD: PROPERTY DETAILS ============ */}
            {currentStep?.id === 'property-details' && (
              <div className="space-y-6">
                <div className="text-center mb-4">
                  <div className="w-20 h-20 rounded-full bg-purple-600/20 border border-purple-500/30 flex items-center justify-center mx-auto mb-4">
                    <MapPin className="text-purple-400" size={32} />
                  </div>
                  <p className="text-slate-400">Enter your rental property address</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Property Address</label>
                  <LocationSearch
                    value={propertyAddress ? { address: propertyAddress, latitude: propertyLatitude || 0, longitude: propertyLongitude || 0 } : null}
                    onChange={(location: LocationResult | null) => {
                      setPropertyAddress(location?.address || '');
                      setPropertyLatitude(location?.latitude ?? null);
                      setPropertyLongitude(location?.longitude ?? null);
                    }}
                    placeholder="Search for your property address..."
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">Min lease (months)</label>
                    <select value={minLeaseMonths} onChange={(e) => setMinLeaseMonths(parseInt(e.target.value))} className="input">
                      {[1, 3, 6, 9, 12].map(m => <option key={m} value={m}>{m}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">Max lease (months)</label>
                    <select value={maxLeaseMonths} onChange={(e) => setMaxLeaseMonths(parseInt(e.target.value))} className="input">
                      {[6, 9, 12, 18, 24, 36].map(m => <option key={m} value={m}>{m}</option>)}
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* ============ LANDLORD: STUDENT PREFERENCES ============ */}
            {currentStep?.id === 'student-prefs' && (
              <div className="space-y-6">
                <div className="text-center mb-4">
                  <div className="w-20 h-20 rounded-full bg-purple-600/20 border border-purple-500/30 flex items-center justify-center mx-auto mb-4">
                    <Users className="text-purple-400" size={32} />
                  </div>
                  <p className="text-slate-400">What types of students do you want to rent to?</p>
                </div>
                <div className="space-y-2">
                  {(Object.entries(STUDENT_TYPE_LABELS) as [StudentType, string][]).map(([key, label]) => (
                    <button key={key} onClick={() => setPreferredStudentTypes(toggleArrayItem(preferredStudentTypes, key))}
                      className={`w-full flex items-center gap-3 p-3 rounded-xl border-2 transition-all text-left ${
                        preferredStudentTypes.includes(key) ? 'border-purple-500 bg-purple-600/10' : 'border-dark-600 bg-dark-800/50 hover:border-dark-500'
                      }`}>
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                        preferredStudentTypes.includes(key) ? 'bg-purple-600 text-white' : 'bg-dark-700 text-slate-400'
                      }`}><GraduationCap size={18} /></div>
                      <span className={`font-medium ${preferredStudentTypes.includes(key) ? 'text-slate-100' : 'text-slate-400'}`}>{label}</span>
                      {preferredStudentTypes.includes(key) && <CheckCircle className="text-purple-400 ml-auto" size={20} />}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* ============ LANDLORD: VERIFICATION REQUIREMENTS ============ */}
            {currentStep?.id === 'verification-reqs' && (
              <div className="space-y-6">
                <div className="text-center mb-4">
                  <div className="w-20 h-20 rounded-full bg-purple-600/20 border border-purple-500/30 flex items-center justify-center mx-auto mb-4">
                    <Shield className="text-purple-400" size={32} />
                  </div>
                  <p className="text-slate-400">What documentation do you require from tenants?</p>
                </div>
                <div className="space-y-2">
                  {(Object.entries(VERIFICATION_REQUIREMENT_LABELS) as [VerificationRequirement, string][]).map(([key, label]) => (
                    <button key={key} onClick={() => setVerificationReqs(toggleArrayItem(verificationReqs, key))}
                      className={`w-full flex items-center gap-3 p-3 rounded-xl border-2 transition-all text-left ${
                        verificationReqs.includes(key) ? 'border-purple-500 bg-purple-600/10' : 'border-dark-600 bg-dark-800/50 hover:border-dark-500'
                      }`}>
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                        verificationReqs.includes(key) ? 'bg-purple-600 text-white' : 'bg-dark-700 text-slate-400'
                      }`}><ShieldCheck size={18} /></div>
                      <span className={`font-medium ${verificationReqs.includes(key) ? 'text-slate-100' : 'text-slate-400'}`}>{label}</span>
                      {verificationReqs.includes(key) && <CheckCircle className="text-purple-400 ml-auto" size={20} />}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-slate-500 text-center">Skip if you don&apos;t have specific requirements</p>
              </div>
            )}

            {/* ============ LANDLORD: PRIORITIES & DEALBREAKERS ============ */}
            {currentStep?.id === 'priorities-dealbreakers' && (
              <div className="space-y-8">
                <div>
                  <h3 className="text-sm font-medium text-slate-300 mb-3 flex items-center gap-2">
                    <Clock size={16} className="text-purple-400" /> What matters most to you?
                  </h3>
                  <div className="space-y-2">
                    {(Object.entries(LANDLORD_PRIORITY_LABELS) as [LandlordPriority, string][]).map(([key, label]) => (
                      <button key={key} onClick={() => setLandlordPriorities(toggleArrayItem(landlordPriorities, key))}
                        className={`w-full flex items-center gap-3 p-3 rounded-xl border-2 transition-all text-left ${
                          landlordPriorities.includes(key) ? 'border-purple-500 bg-purple-600/10' : 'border-dark-600 bg-dark-800/50 hover:border-dark-500'
                        }`}>
                        <span className={`font-medium ${landlordPriorities.includes(key) ? 'text-slate-100' : 'text-slate-400'}`}>{label}</span>
                        {landlordPriorities.includes(key) && <CheckCircle className="text-purple-400 ml-auto" size={20} />}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-slate-300 mb-3 flex items-center gap-2">
                    <Ban size={16} className="text-red-400" /> Dealbreakers
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {(Object.entries(LANDLORD_DEALBREAKER_LABELS) as [LandlordDealbreaker, string][]).map(([key, label]) => (
                      <button key={key} onClick={() => setLandlordDealbreakers(toggleArrayItem(landlordDealbreakers, key))}
                        className={`px-4 py-2 rounded-full border-2 text-sm font-medium transition-all ${
                          landlordDealbreakers.includes(key) ? 'border-red-500/50 bg-red-600/10 text-red-300' : 'border-dark-600 bg-dark-800/50 text-slate-400 hover:border-dark-500'
                        }`}>
                        {landlordDealbreakers.includes(key) && <Ban size={12} className="inline mr-1" />}
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Continue Button */}
      <motion.div className="mt-6 pt-4 border-t border-dark-700 relative z-10" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}>
        <button onClick={handleNext} disabled={isSubmitting || !canProceed()} className="btn btn-primary w-full py-4 disabled:opacity-70">
          {isSubmitting ? (
            <span className="flex items-center gap-2">
              <motion.span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full" animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }} />
              Saving...
            </span>
          ) : isLastStep ? (
            selectedUserType === 'landlord' ? (<>Start Finding Tenants <UserSearch size={18} /></>) : (<>Start Browsing <ArrowRight size={18} /></>)
          ) : (
            <>Continue <ArrowRight size={18} /></>
          )}
        </button>
      </motion.div>

      {/* Verification Modal */}
      <VerificationModal
        isOpen={showVerification}
        onClose={() => setShowVerification(false)}
        onVerified={() => { setPhoneVerified(true); setShowVerification(false); }}
        phone={phone.replace(/\D/g, '')}
        defaultType="phone"
      />
    </div>
  );
}
