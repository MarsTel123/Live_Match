'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { useAppStore } from '../store';
import { MUST_HAVE_OPTIONS, type LookingFor, type UserType } from '../types';
import { 
  ArrowRight, ArrowLeft, Home, Users, Heart, 
  DollarSign, MapPin, Calendar, CheckCircle, Sparkles,
  User, Phone, Briefcase, FileText, ShieldCheck, Building2, UserSearch
} from 'lucide-react';
import { VerificationModal, LocationSearch } from '../components';
import LocationMap from '../components/LocationMap';
import type { SearchLocation } from '../types';
import type { LocationResult } from '../components/LocationSearch';

// User type selection step (first for everyone)
const USER_TYPE_STEP = [
  { id: 'user-type', title: 'Are you a landlord or tenant?' },
];

// Profile info step comes first for all users
// Google users need: phone, age, bio, occupation
// Email+Phone users need: age, bio, occupation
const PROFILE_STEPS_GOOGLE = [
  { id: 'profile-phone', title: 'Add your phone number' },
  { id: 'profile-info', title: 'Tell us about yourself' },
];

const PROFILE_STEPS_EMAIL = [
  { id: 'profile-info', title: 'Tell us about yourself' },
];

// Tenant preference steps (includes location map)
const TENANT_PREFERENCE_STEPS = [
  { id: 'looking-for', title: 'What are you looking for?' },
  { id: 'budget', title: 'What\'s your budget?' },
  { id: 'location', title: 'Where do you want to live?' },
  { id: 'move-in', title: 'When do you want to move?' },
  { id: 'must-haves', title: 'What are your must-haves?' },
  { id: 'nice-to-haves', title: 'Any nice-to-haves?' },
];

// Landlord preference steps (property address instead of map)
const LANDLORD_PREFERENCE_STEPS = [
  { id: 'property-address', title: 'Where is your property?' },
];

export default function OnboardingPage() {
  const router = useRouter();
  const { data: session, update: updateSession } = useSession();
  const { updateUserPreferences, completeOnboarding, setUser, setUserType, userType: storedUserType } = useAppStore();

  // Determine if user signed in with Google (needs phone) or email (already has phone)
  const isGoogleUser = session?.user?.provider === 'google';
  
  // User type selection
  const [selectedUserType, setSelectedUserType] = useState<UserType | null>(storedUserType);
  
  // Build steps based on auth method and user type
  const PROFILE_STEPS = isGoogleUser ? PROFILE_STEPS_GOOGLE : PROFILE_STEPS_EMAIL;
  
  // Dynamically build ALL_STEPS based on user type
  const getSteps = () => {
    const baseSteps = [...USER_TYPE_STEP, ...PROFILE_STEPS];
    if (selectedUserType === 'landlord') {
      return [...baseSteps, ...LANDLORD_PREFERENCE_STEPS];
    }
    return [...baseSteps, ...TENANT_PREFERENCE_STEPS];
  };
  
  const ALL_STEPS = getSteps();

  // Ref to prevent the redirect useEffect from firing during local onboarding completion.
  // Without this, updateSession() triggers the useEffect which overwrites the Zustand
  // userType with a potentially stale session value before the JWT fully refreshes.
  const isCompletingLocallyRef = useRef(false);

  // If onboarding is already complete (check session), redirect to main app.
  // This handles the case where a returning user visits /onboarding after login.
  useEffect(() => {
    if (session?.user?.onboardingComplete && !isCompletingLocallyRef.current) {
      completeOnboarding();
      // Use session userType (DB source of truth) instead of Zustand storedUserType,
      // which may be null after a fresh login/logout cycle
      const sessionUserType = session.user.userType;
      if (sessionUserType) {
        setUserType(sessionUserType);
      }
      if (sessionUserType === 'landlord') {
        router.push('/contracts');
      } else {
        router.push('/swipe/houses');
      }
    }
  }, [session, completeOnboarding, router, setUserType]);
  
  const [step, setStep] = useState(0);
  
  // Profile info state
  const [phone, setPhone] = useState('');
  const [age, setAge] = useState('');
  const [bio, setBio] = useState('');
  const [occupation, setOccupation] = useState('');
  
  // Tenant preference state
  const [lookingFor, setLookingFor] = useState<LookingFor>('both');
  const [budgetMin, setBudgetMin] = useState(1000);
  const [budgetMax, setBudgetMax] = useState(3000);
  const [locationRadius, setLocationRadius] = useState(15);
  const [searchLocation, setSearchLocation] = useState<SearchLocation | null>(null);
  const [neighborhoods, setNeighborhoods] = useState<string[]>([]);
  const [moveInDate, setMoveInDate] = useState('');
  const [mustHaves, setMustHaves] = useState<string[]>([]);
  const [niceToHaves, setNiceToHaves] = useState<string[]>([]);
  
  // Landlord-specific state
  const [propertyAddress, setPropertyAddress] = useState('');
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showVerification, setShowVerification] = useState(false);
  const [phoneVerified, setPhoneVerified] = useState(false);

  const currentStep = ALL_STEPS[step];
  const isLastStep = step === ALL_STEPS.length - 1;
  const progress = ((step + 1) / ALL_STEPS.length) * 100;

  const formatPhoneNumber = (value: string) => {
    const digits = value.replace(/\D/g, '');
    if (digits.length <= 3) return digits;
    if (digits.length <= 6) return `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
    return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6, 10)}`;
  };

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatPhoneNumber(e.target.value);
    setPhone(formatted);
  };

  // Function to complete onboarding in both local state and database
  const handleCompleteOnboarding = async () => {
    setIsSubmitting(true);
    
    try {
      // Save profile info and preferences to database via API
      const profileData: Record<string, unknown> = {
        age: age ? parseInt(age) : undefined,
        bio: bio || undefined,
        occupation: occupation || undefined,
        userType: selectedUserType,
      };
      
      // Add phone for Google users
      if (isGoogleUser && phone) {
        profileData.phone = phone.replace(/\D/g, '');
      }
      
      // Add landlord-specific data
      if (selectedUserType === 'landlord') {
        profileData.propertyAddress = propertyAddress;
      }
      
      // Save to database via API
      await fetch('/api/user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profileData),
      });
      
      // Update local state
      if (selectedUserType) {
        setUserType(selectedUserType);
      }
      completeOnboarding();
      
      // Prevent the redirect useEffect from firing when updateSession triggers
      // a session change — handleCompleteOnboarding manages the redirect itself.
      isCompletingLocallyRef.current = true;
      
      // Trigger session update to refresh onboardingComplete and userType in JWT
      await updateSession();
      
      // Use hard navigation (window.location) instead of router.push() to ensure
      // the destination page loads with a completely fresh session from the JWT cookie.
      // router.push() does a soft client-side nav where the SessionProvider context
      // may still hold stale data, causing the wrong navbar to render.
      if (selectedUserType === 'landlord') {
        window.location.href = '/contracts';
      } else {
        window.location.href = '/swipe/houses';
      }
    } catch (error) {
      console.error('Error completing onboarding:', error);
      // Still complete locally and navigate even if API fails
      if (selectedUserType) {
        setUserType(selectedUserType);
      }
      completeOnboarding();
      if (selectedUserType === 'landlord') {
        window.location.href = '/contracts';
      } else {
        window.location.href = '/swipe/houses';
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const canProceed = () => {
    if (!currentStep) return false;
    
    switch (currentStep.id) {
      case 'user-type':
        return selectedUserType !== null;
      case 'profile-phone':
        return phone.replace(/\D/g, '').length === 10;
      case 'profile-info':
        return age && parseInt(age) >= 18 && parseInt(age) <= 120;
      case 'property-address':
        return propertyAddress.trim().length > 0;
      default:
        return true;
    }
  };

  const handleNext = async () => {
    if (isLastStep) {
      // Save preferences and complete onboarding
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
      await handleCompleteOnboarding();
    } else {
      setStep(step + 1);
    }
  };

  const handleBack = () => {
    if (step > 0) {
      setStep(step - 1);
    }
  };

  const toggleMustHave = (item: string) => {
    if (mustHaves.includes(item)) {
      setMustHaves(mustHaves.filter(i => i !== item));
    } else {
      setMustHaves([...mustHaves, item]);
    }
  };

  const toggleNiceToHave = (item: string) => {
    if (niceToHaves.includes(item)) {
      setNiceToHaves(niceToHaves.filter(i => i !== item));
    } else if (!mustHaves.includes(item)) {
      setNiceToHaves([...niceToHaves, item]);
    }
  };


  return (
    <div className="min-h-screen flex flex-col px-6 py-8 bg-gradient-radial pattern-grid relative">
      {/* Background glow */}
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
          <button
            onClick={handleBack}
            className="w-10 h-10 rounded-full hover:bg-dark-700 flex items-center justify-center transition-colors"
          >
            <ArrowLeft size={20} className="text-slate-200" />
          </button>
        )}
        <h1 
          className="text-2xl font-bold text-slate-100 flex-1"
          style={{ fontFamily: 'var(--font-bricolage)' }}
        >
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
            {/* User Type Selection Step */}
            {currentStep?.id === 'user-type' && (
              <div className="space-y-3">
                <div className="text-center mb-6">
                  <p className="text-slate-400">
                    Choose your role to get the best experience
                  </p>
                </div>
                {[
                  { 
                    value: 'tenant' as UserType, 
                    icon: <UserSearch size={24} />, 
                    title: 'I\'m looking for a place', 
                    desc: 'Find your perfect home or roommates' 
                  },
                  { 
                    value: 'landlord' as UserType, 
                    icon: <Building2 size={24} />, 
                    title: 'I\'m a landlord', 
                    desc: 'List your property and create contracts' 
                  },
                ].map((option) => (
                  <button
                    key={option.value}
                    onClick={() => setSelectedUserType(option.value)}
                    className={`w-full flex items-center gap-4 p-4 rounded-2xl border-2 transition-all text-left ${
                      selectedUserType === option.value
                        ? 'border-purple-500 bg-purple-600/10'
                        : 'border-dark-600 bg-dark-800/50 hover:border-dark-500'
                    }`}
                  >
                    <div className={`w-14 h-14 rounded-xl flex items-center justify-center ${
                      selectedUserType === option.value ? 'bg-purple-600 text-white' : 'bg-dark-700 text-slate-400'
                    }`}>
                      {option.icon}
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold text-slate-100">{option.title}</p>
                      <p className="text-sm text-slate-400">{option.desc}</p>
                    </div>
                    {selectedUserType === option.value && (
                      <CheckCircle className="text-purple-400" size={24} />
                    )}
                  </button>
                ))}
              </div>
            )}

            {/* Property Address Step (Landlords only) */}
            {currentStep?.id === 'property-address' && (
              <div className="space-y-6">
                <div className="text-center mb-8">
                  <div className="w-20 h-20 rounded-full bg-purple-600/20 border border-purple-500/30 flex items-center justify-center mx-auto mb-4">
                    <MapPin className="text-purple-400" size={32} />
                  </div>
                  <p className="text-slate-400">
                    Enter the address of the property you want to rent out
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Property Address
                  </label>
                  <LocationSearch
                    value={propertyAddress ? { address: propertyAddress, latitude: 0, longitude: 0 } : null}
                    onChange={(location: LocationResult | null) => {
                      setPropertyAddress(location?.address || '');
                    }}
                    placeholder="Search for your property address..."
                  />
                </div>
              </div>
            )}

            {/* Profile Phone Step (Google users only) */}
            {currentStep?.id === 'profile-phone' && (
              <div className="space-y-6">
                <div className="text-center mb-8">
                  <div className="w-20 h-20 rounded-full bg-purple-600/20 border border-purple-500/30 flex items-center justify-center mx-auto mb-4">
                    <Phone className="text-purple-400" size={32} />
                  </div>
                  <p className="text-slate-400">
                    We need your phone number to help you connect with roommates
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Phone Number
                  </label>
                  <div className="flex gap-3">
                    <input
                      type="tel"
                      value={phone}
                      onChange={handlePhoneChange}
                      placeholder="(555) 555-5555"
                      className="input text-lg flex-1"
                    />
                    {phone.replace(/\D/g, '').length === 10 && (
                      <button
                        type="button"
                        onClick={() => setShowVerification(true)}
                        className={`btn ${phoneVerified ? 'bg-emerald-600 text-white' : 'btn-secondary'} whitespace-nowrap`}
                        disabled={phoneVerified}
                      >
                        {phoneVerified ? (
                          <>
                            <CheckCircle size={18} />
                            Verified
                          </>
                        ) : (
                          <>
                            <ShieldCheck size={18} />
                            Verify
                          </>
                        )}
                      </button>
                    )}
                  </div>
                  {phoneVerified && (
                    <p className="text-xs text-emerald-400 mt-2 flex items-center gap-1">
                      <CheckCircle size={12} />
                      Your phone number has been verified
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Profile Info Step */}
            {currentStep?.id === 'profile-info' && (
              <div className="space-y-6">
                <div className="text-center mb-6">
                  <div className="w-20 h-20 rounded-full bg-purple-600/20 border border-purple-500/30 flex items-center justify-center mx-auto mb-4">
                    <User className="text-purple-400" size={32} />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    <Calendar size={14} className="inline mr-1" />
                    Age *
                  </label>
                  <input
                    type="number"
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    placeholder="Your age"
                    min="18"
                    max="120"
                    className="input"
                    required
                  />
                  <p className="text-xs text-slate-500 mt-1">Must be 18 or older</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    <Briefcase size={14} className="inline mr-1" />
                    Occupation
                  </label>
                  <input
                    type="text"
                    value={occupation}
                    onChange={(e) => setOccupation(e.target.value)}
                    placeholder="e.g., Software Engineer, Student, Teacher"
                    className="input"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    <FileText size={14} className="inline mr-1" />
                    Bio
                  </label>
                  <textarea
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Tell potential roommates a bit about yourself..."
                    rows={4}
                    maxLength={500}
                    className="input resize-none"
                  />
                  <p className="text-xs text-slate-500 mt-1">{bio.length}/500 characters</p>
                </div>
              </div>
            )}

            {/* Step: Looking For */}
            {currentStep?.id === 'looking-for' && (
              <div className="space-y-3">
                {[
                  { value: 'house', icon: <Home size={24} />, title: 'Find a Home', desc: 'Browse available rentals' },
                  { value: 'roommate', icon: <Users size={24} />, title: 'Find Roommates', desc: 'Match with compatible people' },
                  { value: 'both', icon: <Heart size={24} />, title: 'Both', desc: 'Find homes AND roommates' },
                ].map((option) => (
                  <button
                    key={option.value}
                    onClick={() => setLookingFor(option.value as LookingFor)}
                    className={`w-full flex items-center gap-4 p-4 rounded-2xl border-2 transition-all text-left ${
                      lookingFor === option.value
                        ? 'border-purple-500 bg-purple-600/10'
                        : 'border-dark-600 bg-dark-800/50 hover:border-dark-500'
                    }`}
                  >
                    <div className={`w-14 h-14 rounded-xl flex items-center justify-center ${
                      lookingFor === option.value ? 'bg-purple-600 text-white' : 'bg-dark-700 text-slate-400'
                    }`}>
                      {option.icon}
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold text-slate-100">{option.title}</p>
                      <p className="text-sm text-slate-400">{option.desc}</p>
                    </div>
                    {lookingFor === option.value && (
                      <CheckCircle className="text-purple-400" size={24} />
                    )}
                  </button>
                ))}
              </div>
            )}

            {/* Step: Budget */}
            {currentStep?.id === 'budget' && (
              <div className="space-y-8">
                <div className="text-center">
                  <div className="flex items-center justify-center gap-2 mb-2">
                    <DollarSign className="text-purple-400" size={24} />
                  </div>
                  <p className="text-3xl font-bold text-slate-100" style={{ fontFamily: 'var(--font-bricolage)' }}>
                    ${budgetMin.toLocaleString()} - ${budgetMax.toLocaleString()}
                  </p>
                  <p className="text-slate-400">per month</p>
                </div>

                <div className="space-y-6">
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-3">
                      Minimum Budget
                    </label>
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
                      className="w-full"
                    />
                    <div className="flex justify-between text-xs text-slate-500 mt-1">
                      <span>$500</span>
                      <span>$5,000</span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-3">
                      Maximum Budget
                    </label>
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
                      className="w-full"
                    />
                    <div className="flex justify-between text-xs text-slate-500 mt-1">
                      <span>$500</span>
                      <span>$10,000</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Step: Location */}
            {currentStep?.id === 'location' && (
              <div>
                <LocationMap
                  value={searchLocation}
                  onChange={(location) => setSearchLocation(location)}
                  radius={locationRadius}
                  onRadiusChange={(r) => setLocationRadius(r)}
                  placeholder="Search for an address or city..."
                />
              </div>
            )}

            {/* Step: Move-in Date */}
            {currentStep?.id === 'move-in' && (
              <div className="space-y-6">
                <div className="text-center mb-8">
                  <Calendar className="mx-auto text-purple-400 mb-4" size={48} />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Preferred move-in date
                  </label>
                  <input
                    type="date"
                    value={moveInDate}
                    onChange={(e) => setMoveInDate(e.target.value)}
                    min={new Date().toISOString().split('T')[0]}
                    className="input text-lg"
                  />
                </div>

                <div className="flex flex-wrap gap-2 mt-4">
                  {['ASAP', '1 month', '2 months', '3+ months'].map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => {
                        const date = new Date();
                        if (option === 'ASAP') date.setDate(date.getDate() + 7);
                        else if (option === '1 month') date.setMonth(date.getMonth() + 1);
                        else if (option === '2 months') date.setMonth(date.getMonth() + 2);
                        else date.setMonth(date.getMonth() + 3);
                        setMoveInDate(date.toISOString().split('T')[0]);
                      }}
                      className="tag hover:bg-dark-600 transition-colors"
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Step: Must-haves */}
            {currentStep?.id === 'must-haves' && (
              <div className="space-y-4">
                <p className="text-slate-400 text-sm mb-4">
                  Select features you can't live without. We'll filter out listings that don't match.
                </p>
                <div className="flex flex-wrap gap-2">
                  {MUST_HAVE_OPTIONS.map((option) => (
                    <button
                      key={option}
                      onClick={() => toggleMustHave(option)}
                      className={`tag transition-all ${
                        mustHaves.includes(option)
                          ? 'tag-purple'
                          : 'hover:bg-dark-600'
                      }`}
                    >
                      {mustHaves.includes(option) && <CheckCircle size={14} />}
                      {option}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Step: Nice-to-haves */}
            {currentStep?.id === 'nice-to-haves' && (
              <div className="space-y-4">
                <p className="text-slate-400 text-sm mb-4">
                  <Sparkles size={14} className="inline text-purple-400" /> These help us rank listings but won't exclude them.
                </p>
                <div className="flex flex-wrap gap-2">
                  {MUST_HAVE_OPTIONS.filter(opt => !mustHaves.includes(opt)).map((option) => (
                    <button
                      key={option}
                      onClick={() => toggleNiceToHave(option)}
                      className={`tag transition-all ${
                        niceToHaves.includes(option)
                          ? 'tag-emerald'
                          : 'hover:bg-dark-600'
                      }`}
                    >
                      {niceToHaves.includes(option) && <CheckCircle size={14} />}
                      {option}
                    </button>
                  ))}
                </div>
                {mustHaves.length > 0 && (
                  <div className="mt-6 p-4 bg-purple-600/10 border border-purple-500/20 rounded-xl">
                    <p className="text-sm font-medium text-purple-300 mb-2">Your must-haves:</p>
                    <div className="flex flex-wrap gap-1">
                      {mustHaves.map(item => (
                        <span key={item} className="tag tag-purple text-xs">{item}</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Continue Button */}
      <motion.div
        className="mt-6 pt-4 border-t border-dark-700 relative z-10"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
      >
        <button
          onClick={handleNext}
          disabled={isSubmitting || !canProceed()}
          className="btn btn-primary w-full py-4 disabled:opacity-70"
        >
          {isSubmitting ? (
            <span className="flex items-center gap-2">
              <motion.span
                className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full"
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
              />
              Saving...
            </span>
          ) : isLastStep ? (
            selectedUserType === 'landlord' ? (
              <>
                Get Started
                <Building2 size={18} />
              </>
            ) : (
              <>
                Start Swiping
                <Sparkles size={18} />
              </>
            )
          ) : (
            <>
              Continue
              <ArrowRight size={18} />
            </>
          )}
        </button>
        {/* Only show skip for tenants after profile steps */}
        {!isLastStep && selectedUserType === 'tenant' && step >= USER_TYPE_STEP.length + PROFILE_STEPS.length && (
          <button
            onClick={handleCompleteOnboarding}
            disabled={isSubmitting}
            className="w-full text-center text-slate-500 text-sm mt-3 hover:text-slate-300 disabled:opacity-50"
          >
            Skip for now
          </button>
        )}
      </motion.div>

      {/* Verification Modal for phone */}
      <VerificationModal
        isOpen={showVerification}
        onClose={() => setShowVerification(false)}
        onVerified={() => {
          setPhoneVerified(true);
          setShowVerification(false);
        }}
        phone={phone.replace(/\D/g, '')}
        defaultType="phone"
      />
    </div>
  );
}
