// Core types for LiveMatch - College Housing Platform

// ============================================================
// Enums & Primitives
// ============================================================

export type UserType = 'landlord' | 'tenant';
export type StudentType = 'undergraduate' | 'graduate' | 'postdoc' | 'other';
export type FundingSource = 'job' | 'parents' | 'savings' | 'financial_aid' | 'loans' | 'other';
export type LandlordPriority = 'stability' | 'quiet' | 'maximize_rent';
export type LandlordDealbreaker = 'parties' | 'pets' | 'occupancy_over_limit' | 'smoking' | 'short_term';
export type VerificationRequirement = 'job_proof' | 'guarantor' | 'bank_statements' | 'student_id';
export type MatchStage = 'interest_expressed' | 'landlord_approved' | 'call_scheduled' | 'tour_completed' | 'application_submitted' | 'documents_signed' | 'declined';
export type AcademicTerm = 'fall' | 'winter' | 'spring' | 'summer';

// Keep for backward compat in DB but not used in new onboarding
export type LookingFor = 'house' | 'roommate' | 'both';

// ============================================================
// School
// ============================================================

export interface AcademicTermDates {
  start: string;
  end: string;
}

export interface SchoolAcademicTerms {
  [year: string]: {
    [term in AcademicTerm]?: AcademicTermDates;
  };
}

export interface School {
  id: string;
  name: string; // 'UCLA', 'USC'
  fullName: string; // 'University of California, Los Angeles'
  city: string;
  state: string;
  latitude: number;
  longitude: number;
  defaultNeighborhoods: string[];
  academicTerms: SchoolAcademicTerms;
  isActive: boolean;
}

// ============================================================
// Location
// ============================================================

export interface SearchLocation {
  address: string;
  latitude: number;
  longitude: number;
  city?: string;
  state?: string;
  country?: string;
}

// ============================================================
// User Preferences (student)
// ============================================================

export interface StudentPreferences {
  schoolId: string;
  studentType: StudentType;
  graduationYear: number;
  fundingSources: FundingSource[];
  academicTermStart: string;
  academicTermEnd: string;
  leaseDurationMonths: number;
  budgetMin: number;
  budgetMax: number;
  locationRadius: number; // in miles
  searchLocation?: SearchLocation | null;
  preferredNeighborhoods: string[];
  eduEmail?: string;
  eduEmailVerified?: boolean;
  studentIdVerified?: boolean;
}

// ============================================================
// Landlord Preferences
// ============================================================

export interface LandlordPreferences {
  targetSchoolIds: string[];
  preferredStudentTypes: StudentType[];
  verificationRequirements: VerificationRequirement[];
  landlordPriorities: LandlordPriority[];
  landlordDealbreakers: LandlordDealbreaker[];
  minLeaseMonths: number;
  maxLeaseMonths: number;
}

// ============================================================
// Legacy UserPreferences (kept for backward compat during migration)
// ============================================================

export interface UserPreferences {
  lookingFor: LookingFor;
  budgetMin: number;
  budgetMax: number;
  locationRadius: number;
  searchLocation?: SearchLocation | null;
  moveInDate: string;
  mustHaves: string[];
  niceToHaves: string[];
  preferredNeighborhoods: string[];
}

// ============================================================
// Lifestyle
// ============================================================

export interface LifestylePreferences {
  cleanliness: 'very_clean' | 'clean' | 'moderate' | 'relaxed';
  sleepSchedule: 'early_bird' | 'night_owl' | 'flexible';
  guests: 'often' | 'sometimes' | 'rarely' | 'never';
  pets: 'have_pets' | 'love_pets' | 'no_pets';
  smoking: 'smoker' | 'outside_only' | 'non_smoker';
  workFromHome: 'always' | 'sometimes' | 'never';
  noiseLevel: 'quiet' | 'moderate' | 'lively';
}

// ============================================================
// User
// ============================================================

export interface User {
  id: string;
  email: string;
  phone?: string;
  name: string;
  age?: number;
  bio?: string;
  occupation?: string;
  photos: string[];
  userType: UserType;

  // Student-specific
  studentPreferences?: StudentPreferences;
  schoolId?: string;

  // Landlord-specific
  landlordPreferences?: LandlordPreferences;
  propertyAddress?: string;

  // Legacy (kept for backward compat)
  preferences: UserPreferences;
  lifestyle?: LifestylePreferences;

  // Verification
  emailVerified?: boolean;
  phoneVerified?: boolean;
  eduEmailVerified?: boolean;
  studentIdVerified?: boolean;

  createdAt: string;
}

// ============================================================
// House / Property
// ============================================================

export interface HouseFeatures {
  pool?: boolean;
  garage?: boolean;
  garageSpaces?: number;
  coolingType?: 'central' | 'window' | 'none';
  heatingType?: 'central' | 'radiator' | 'none';
  petFriendly?: boolean;
  parking?: boolean;
  laundry?: 'in_unit' | 'in_building' | 'nearby' | 'none';
  furnished?: boolean;
}

export interface House {
  id: string;
  photos: string[];

  // Address & Location
  formattedAddress: string;
  city: string;
  state: string;
  zipCode: string;
  latitude?: number;
  longitude?: number;
  propertyType: 'apartment' | 'house' | 'condo' | 'townhouse' | 'studio';
  bedrooms: number;
  bathrooms: number;
  squareFootage?: number;
  features: HouseFeatures;
  rent: number;

  // Campus-specific
  schoolId?: string;
  distanceToCampus?: number; // miles
  availableTerm?: AcademicTerm;
  availableYear?: number;
  minLeaseMonths?: number;
  maxLeaseMonths?: number;
  studentTypesAccepted?: StudentType[];
  verificationRequired?: VerificationRequirement[];
  landlordDealbreakers?: LandlordDealbreaker[];
  maxOccupants?: number;

  // Details
  yearBuilt?: number;
  lotSize?: number;
  subdivision?: string;
  hoa?: {
    fee?: number;
    frequency?: 'monthly' | 'yearly';
  };

  // Listing metadata
  availableDate: string;
  description?: string;
  listerId: string;
  listerName?: string;
  listerEmail?: string;
  listerPhone?: string;
  utilities?: 'included' | 'partial' | 'not_included';
  deposit?: number;
  createdAt: string;
}

// ============================================================
// Interest Match (Asymmetric matching funnel)
// ============================================================

export interface InterestMatch {
  id: string;
  studentId: string;
  landlordId: string;
  houseId: string;
  stage: MatchStage;
  studentSwipedAt: string;
  landlordRespondedAt?: string;
  callScheduledAt?: string;
  callNotes?: string;
  tourCompletedAt?: string;
  tourType?: 'virtual' | '3d' | 'in_person';
  applicationSubmittedAt?: string;
  documentsSignedAt?: string;
  declinedReason?: string;
  lastMessageAt?: string;
  createdAt: string;
  updatedAt: string;
}

// With joined data for display
export interface InterestMatchWithDetails extends InterestMatch {
  student?: User;
  landlord?: User;
  house?: House;
}

// ============================================================
// Swipe Limit (Anti-spam)
// ============================================================

export interface SwipeLimit {
  id: string;
  userId: string;
  date: string;
  swipeCount: number;
}

// ============================================================
// Legacy types (kept for backward compat)
// ============================================================

export interface Roommate {
  id: string;
  name: string;
  age: number;
  bio: string;
  photos: string[];
  budgetMin: number;
  budgetMax: number;
  preferredNeighborhoods: string[];
  moveInDate: string;
  lifestyle: LifestylePreferences;
  occupation?: string;
  createdAt: string;
}

export interface Match {
  id: string;
  usersIds: [string, string];
  createdAt: string;
  lastMessageAt?: string;
}

export interface Message {
  id: string;
  matchId?: string;
  interestMatchId?: string;
  senderId: string;
  content: string;
  createdAt: string;
  read: boolean;
}

export interface SavedHome {
  id: string;
  houseId: string;
  userId: string;
  savedAt: string;
  contacted: boolean;
  notes?: string;
}

export interface Report {
  id: string;
  reporterId: string;
  reportedId: string;
  reportedType: 'user' | 'house';
  reason: string;
  details?: string;
  createdAt: string;
}

export interface SwipeAction {
  id: string;
  swiperId: string;
  targetId: string;
  targetType: 'house' | 'roommate';
  action: 'like' | 'pass';
  createdAt: string;
}

// ============================================================
// Constants
// ============================================================

export const STUDENT_TYPE_LABELS: Record<StudentType, string> = {
  undergraduate: 'Undergraduate',
  graduate: 'Graduate',
  postdoc: 'Postdoc',
  other: 'Other',
};

export const FUNDING_SOURCE_LABELS: Record<FundingSource, string> = {
  job: 'Job / Employment',
  parents: 'Parents / Family',
  savings: 'Personal Savings',
  financial_aid: 'Financial Aid',
  loans: 'Student Loans',
  other: 'Other',
};

export const LANDLORD_PRIORITY_LABELS: Record<LandlordPriority, string> = {
  stability: 'Tenant Stability',
  quiet: 'Quiet Environment',
  maximize_rent: 'Maximize Rent',
};

export const LANDLORD_DEALBREAKER_LABELS: Record<LandlordDealbreaker, string> = {
  parties: 'No Parties',
  pets: 'No Pets',
  occupancy_over_limit: 'No Over-Occupancy',
  smoking: 'No Smoking',
  short_term: 'No Short-Term Leases',
};

export const VERIFICATION_REQUIREMENT_LABELS: Record<VerificationRequirement, string> = {
  job_proof: 'Proof of Employment',
  guarantor: 'Co-signer / Guarantor',
  bank_statements: 'Bank Statements',
  student_id: 'Student ID Verification',
};

export const MATCH_STAGE_LABELS: Record<MatchStage, string> = {
  interest_expressed: 'Interest Expressed',
  landlord_approved: 'Approved',
  call_scheduled: 'Call Scheduled',
  tour_completed: 'Tour Completed',
  application_submitted: 'Application Submitted',
  documents_signed: 'Lease Signed',
  declined: 'Declined',
};

export const MATCH_STAGE_ORDER: MatchStage[] = [
  'interest_expressed',
  'landlord_approved',
  'call_scheduled',
  'tour_completed',
  'application_submitted',
  'documents_signed',
];

export const ACADEMIC_TERM_LABELS: Record<AcademicTerm, string> = {
  fall: 'Fall',
  winter: 'Winter',
  spring: 'Spring',
  summer: 'Summer',
};

export const MUST_HAVE_OPTIONS = [
  'Private room',
  'Parking',
  'Pets allowed',
  'Furnished',
  'In-unit laundry',
  'In-building laundry',
  'Air conditioning',
  'Dishwasher',
  'Balcony/Patio',
  'Natural light',
  'Home office space',
  'Gym access',
  'Pool access',
  'Short commute (<30 min)',
  'Near public transit',
  'Quiet neighborhood',
  'Near grocery stores',
  'Near restaurants/bars',
] as const;

export const LIFESTYLE_LABELS = {
  cleanliness: {
    very_clean: 'Very Clean',
    clean: 'Clean',
    moderate: 'Moderate',
    relaxed: 'Relaxed',
  },
  sleepSchedule: {
    early_bird: 'Early Bird',
    night_owl: 'Night Owl',
    flexible: 'Flexible',
  },
  guests: {
    often: 'Often',
    sometimes: 'Sometimes',
    rarely: 'Rarely',
    never: 'Never',
  },
  pets: {
    have_pets: 'I have pets',
    love_pets: 'Love pets',
    no_pets: 'No pets please',
  },
  smoking: {
    smoker: 'Smoker',
    outside_only: 'Outside only',
    non_smoker: 'Non-smoker',
  },
  workFromHome: {
    always: 'Always WFH',
    sometimes: 'Sometimes WFH',
    never: 'Office-based',
  },
  noiseLevel: {
    quiet: 'Quiet',
    moderate: 'Moderate',
    lively: 'Lively',
  },
} as const;

// ============================================================
// Recommendation / Scoring
// ============================================================

/** A house returned from the API with its recommendation score */
export interface ScoredHouseResult {
  matchScore: number      // 0-100 combined score
  matchReasons: string[]  // Human-readable match reasons
}

// ============================================================
// Lease Contract types for landlords (unchanged)
// ============================================================

export interface LeaseContract {
  id: string;
  landlordId: string;
  createdAt: string;
  updatedAt: string;
  status: 'draft' | 'pending_signature' | 'signed' | 'active' | 'expired';

  // Section 1: Parties
  landlordName: string;
  landlordMailingAddress: string;
  tenantNames: string[];
  additionalOccupants: string[];

  // Section 2: Property Details
  propertyAddress: string;
  residenceType: 'apartment' | 'house' | 'condo' | 'other';
  residenceTypeOther?: string;
  bedrooms: number;
  bathrooms: number;

  // Section 3: Lease Term
  leaseStartDate: string;
  leaseEndDate: string;

  // Section 4: Rent
  monthlyRent: number;
  rentDueDay: number;

  // Section 5: Security Deposit
  hasSecurityDeposit: boolean;
  securityDepositAmount?: number;
  depositReturnDays?: number;

  // Section 6: Late Fee
  hasLateFee: boolean;
  lateFeeType?: 'fixed' | 'interest';
  lateFeeFixedAmount?: number;
  lateFeeFixedPer?: 'occurrence' | 'day';
  lateFeeInterestRate?: number;

  // Section 7: NSF Fee
  hasNsfFee: boolean;
  nsfFeeAmount?: number;

  // Section 8: Early Move-in
  allowEarlyMoveIn: boolean;
  earlyMoveInDate?: string;
  earlyMoveInProrated?: number;

  // Section 9: Pre-payment
  requiresPrePayment: boolean;
  prePaymentAmount?: number;
  prePaymentStartDate?: string;
  prePaymentEndDate?: string;

  // Section 10: Payment Methods
  paymentMethods: ('ach' | 'cash' | 'check' | 'credit_card' | 'paypal' | 'venmo' | 'zelle' | 'other')[];
  paypalEmail?: string;
  venmoUsername?: string;
  zelleContact?: string;
  otherPaymentMethod?: string;

  // Section 11: Pets
  petsAllowed: boolean;
  petCount?: number;
  petTypes?: string;
  petMaxWeight?: number;
  petDeposit?: number;
  petDepositRefundable?: boolean;

  // Section 12: Smoking
  smokingAllowed: boolean;

  // Section 13: Parking
  parkingProvided: boolean;
  parkingSpaces?: number;
  parkingFee?: number;
  parkingFeeDescription?: string;

  // Section 14: Furniture
  isFurnished: boolean;
  furnishedAreas?: ('bathroom' | 'bedroom' | 'dining' | 'kitchen' | 'living' | 'other')[];
  furnishedAreasOther?: string;

  // Section 15: Appliances
  hasAppliances: boolean;
  appliances?: ('ceiling_fans' | 'dishwasher' | 'dryer' | 'disposal' | 'microwave' | 'refrigerator' | 'stove_oven' | 'washer' | 'water_heater' | 'other')[];
  appliancesOther?: string;

  // Section 16: Utilities & Services
  landlordCoversUtilities: boolean;
  coveredUtilities?: ('cable' | 'gas_oil_propane' | 'electricity' | 'internet' | 'landscaping' | 'water_sewer' | 'trash' | 'other')[];
  coveredUtilitiesOther?: string;

  // Section 17: Renters Insurance
  requiresRentersInsurance: boolean;
  minCoverageAmount?: number;

  // Section 18: Move-in Inspection
  requiresMoveInInspection: boolean;

  // Section 19: Subletting
  sublettingPolicy: 'not_allowed' | 'with_consent';

  // Section 20: Notice Addresses
  landlordNoticeAddress: string;
  useLandlordAddressForNotice: boolean;
  tenantNoticeAddress: string;
  usePropertyAddressForTenantNotice: boolean;

  // Section 21: Additional Terms
  additionalTerms?: string;

  // Section 22: Disclosures
  providesLeadPaintDisclosure: boolean;
  providesEpaPamphlet: boolean;
  providesMoveInChecklist: boolean;
  additionalDisclosures?: string[];

  // California-specific Disclosures
  ab1482Exempt: boolean;
  bedBugAcknowledgment: boolean;
  smokeCODetectorsBatteryOperated: boolean;
  prop65Applicable: boolean;
  prop65Description?: string;
  hasDemolitionPermit: boolean;
  demolitionPermitDescription?: string;
  hasDeathInProperty: boolean;
  deathDescription?: string;
  floodAreaStatus: 'no_knowledge' | 'aware';
  floodAreaReason?: string;
  builtBefore1978: boolean;
  previouslyTreatedForMold: boolean;
  nearOrdnanceLocation: boolean;
  ordnanceDescription?: string;
  usesPestControl: boolean;
  pestControlDescription?: string;
  hasSharedMeteredUtilities: boolean;
  sharedUtilitiesBillingDescription?: string;
  methFentanylStatus: 'contaminated_decontaminating' | 'contaminated_safe' | 'no_knowledge';
  waterBilling: 'included' | 'separately_charged';

  // Signature Info
  landlordSignatureDate?: string;
  tenantSignatureDates?: { name: string; date: string }[];
}
