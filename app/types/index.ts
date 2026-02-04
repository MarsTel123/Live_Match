// Core types for LiveMatch

export type LookingFor = 'house' | 'roommate' | 'both';

export interface SearchLocation {
  address: string;
  latitude: number;
  longitude: number;
  city?: string;
  state?: string;
  country?: string;
}

export interface UserPreferences {
  lookingFor: LookingFor;
  budgetMin: number;
  budgetMax: number;
  locationRadius: number; // in miles
  searchLocation?: SearchLocation | null; // User's selected search center
  moveInDate: string;
  mustHaves: string[];
  niceToHaves: string[];
  preferredNeighborhoods: string[];
}

export interface LifestylePreferences {
  cleanliness: 'very_clean' | 'clean' | 'moderate' | 'relaxed';
  sleepSchedule: 'early_bird' | 'night_owl' | 'flexible';
  guests: 'often' | 'sometimes' | 'rarely' | 'never';
  pets: 'have_pets' | 'love_pets' | 'no_pets';
  smoking: 'smoker' | 'outside_only' | 'non_smoker';
  workFromHome: 'always' | 'sometimes' | 'never';
  noiseLevel: 'quiet' | 'moderate' | 'lively';
}

export interface User {
  id: string;
  email: string;
  phone?: string;
  name: string;
  age?: number;
  bio?: string;
  occupation?: string;
  photos: string[];
  preferences: UserPreferences;
  lifestyle?: LifestylePreferences;
  createdAt: string;
}

// Features object for housing listings
export interface HouseFeatures {
  pool?: boolean;
  garage?: boolean;
  garageSpaces?: number;
  coolingType?: 'central' | 'window' | 'none';
  heatingType?: 'central' | 'radiator' | 'none';
  // Legacy features for backwards compatibility
  petFriendly?: boolean;
  parking?: boolean;
  laundry?: 'in_unit' | 'in_building' | 'nearby' | 'none';
  furnished?: boolean;
}

export interface House {
  id: string;
  photos: string[];
  
  // === Card Display (Primary Info) ===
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
  rent: number; // Monthly rent for card display
  
  // === Must-have (Filters) ===
  // city, state, zipCode, bedrooms, bathrooms, propertyType are used for filtering
  
  // === Nice-to-have (Details Page) ===
  yearBuilt?: number;
  lotSize?: number; // in sqft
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
  matchId: string;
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

// Feature options for forms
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
