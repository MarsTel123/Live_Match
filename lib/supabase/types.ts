// Database types for Supabase
// These map to the existing TypeScript types in app/types/index.ts

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

// Existing enums
export type LookingFor = 'house' | 'roommate' | 'both'
export type Cleanliness = 'very_clean' | 'clean' | 'moderate' | 'relaxed'
export type SleepSchedule = 'early_bird' | 'night_owl' | 'flexible'
export type GuestFrequency = 'often' | 'sometimes' | 'rarely' | 'never'
export type PetPreference = 'have_pets' | 'love_pets' | 'no_pets'
export type SmokingPreference = 'smoker' | 'outside_only' | 'non_smoker'
export type WorkFromHome = 'always' | 'sometimes' | 'never'
export type NoiseLevel = 'quiet' | 'moderate' | 'lively'
export type PropertyType = 'apartment' | 'house' | 'condo' | 'townhouse' | 'studio'
export type CoolingType = 'central' | 'window' | 'none'
export type HeatingType = 'central' | 'radiator' | 'none'
export type Laundry = 'in_unit' | 'in_building' | 'nearby' | 'none'
export type Utilities = 'included' | 'partial' | 'not_included'
export type SwipeActionType = 'like' | 'pass'
export type TargetType = 'house' | 'roommate'
export type ReportedType = 'user' | 'house'
export type HoaFrequency = 'monthly' | 'yearly'

// New college-specific enums
export type StudentType = 'undergraduate' | 'graduate' | 'postdoc' | 'other'
export type FundingSource = 'job' | 'parents' | 'savings' | 'financial_aid' | 'loans' | 'other'
export type LandlordPriority = 'stability' | 'quiet' | 'maximize_rent'
export type LandlordDealbreaker = 'parties' | 'pets' | 'occupancy_over_limit' | 'smoking' | 'short_term'
export type VerificationRequirement = 'job_proof' | 'guarantor' | 'bank_statements' | 'student_id'
export type MatchStage = 'interest_expressed' | 'landlord_approved' | 'call_scheduled' | 'tour_completed' | 'application_submitted' | 'documents_signed' | 'declined'
export type AcademicTerm = 'fall' | 'winter' | 'spring' | 'summer'
export type UserType = 'landlord' | 'tenant'

export interface Database {
  public: {
    Tables: {
      schools: {
        Row: {
          id: string
          name: string
          full_name: string
          city: string
          state: string
          latitude: number | null
          longitude: number | null
          default_neighborhoods: string[]
          academic_terms: Json
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          full_name: string
          city: string
          state: string
          latitude?: number | null
          longitude?: number | null
          default_neighborhoods?: string[]
          academic_terms?: Json
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          full_name?: string
          city?: string
          state?: string
          latitude?: number | null
          longitude?: number | null
          default_neighborhoods?: string[]
          academic_terms?: Json
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      users: {
        Row: {
          id: string
          email: string
          phone: string | null
          name: string
          age: number | null
          bio: string | null
          photos: string[]
          user_type: UserType
          looking_for: LookingFor
          budget_min: number
          budget_max: number
          location_radius: number
          move_in_date: string | null
          must_haves: string[]
          nice_to_haves: string[]
          preferred_neighborhoods: string[]
          cleanliness: Cleanliness | null
          sleep_schedule: SleepSchedule | null
          guests: GuestFrequency | null
          pets: PetPreference | null
          smoking: SmokingPreference | null
          work_from_home: WorkFromHome | null
          noise_level: NoiseLevel | null
          occupation: string | null
          onboarding_complete: boolean
          email_verified: boolean
          phone_verified: boolean
          // Student-specific
          school_id: string | null
          student_type: StudentType | null
          graduation_year: number | null
          funding_sources: FundingSource[]
          academic_term_start: string | null
          academic_term_end: string | null
          lease_duration_months: number | null
          edu_email: string | null
          edu_email_verified: boolean
          student_id_verified: boolean
          // Landlord-specific
          property_address: string | null
          target_school_ids: string[]
          preferred_student_types: StudentType[]
          verification_requirements: VerificationRequirement[]
          landlord_priorities: LandlordPriority[]
          landlord_dealbreakers: LandlordDealbreaker[]
          min_lease_months: number | null
          max_lease_months: number | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          email: string
          phone?: string | null
          name: string
          age?: number | null
          bio?: string | null
          photos?: string[]
          user_type?: UserType
          looking_for?: LookingFor
          budget_min?: number
          budget_max?: number
          location_radius?: number
          move_in_date?: string | null
          must_haves?: string[]
          nice_to_haves?: string[]
          preferred_neighborhoods?: string[]
          cleanliness?: Cleanliness | null
          sleep_schedule?: SleepSchedule | null
          guests?: GuestFrequency | null
          pets?: PetPreference | null
          smoking?: SmokingPreference | null
          work_from_home?: WorkFromHome | null
          noise_level?: NoiseLevel | null
          occupation?: string | null
          onboarding_complete?: boolean
          email_verified?: boolean
          phone_verified?: boolean
          school_id?: string | null
          student_type?: StudentType | null
          graduation_year?: number | null
          funding_sources?: FundingSource[]
          academic_term_start?: string | null
          academic_term_end?: string | null
          lease_duration_months?: number | null
          edu_email?: string | null
          edu_email_verified?: boolean
          student_id_verified?: boolean
          property_address?: string | null
          target_school_ids?: string[]
          preferred_student_types?: StudentType[]
          verification_requirements?: VerificationRequirement[]
          landlord_priorities?: LandlordPriority[]
          landlord_dealbreakers?: LandlordDealbreaker[]
          min_lease_months?: number | null
          max_lease_months?: number | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          phone?: string | null
          name?: string
          age?: number | null
          bio?: string | null
          photos?: string[]
          user_type?: UserType
          looking_for?: LookingFor
          budget_min?: number
          budget_max?: number
          location_radius?: number
          move_in_date?: string | null
          must_haves?: string[]
          nice_to_haves?: string[]
          preferred_neighborhoods?: string[]
          cleanliness?: Cleanliness | null
          sleep_schedule?: SleepSchedule | null
          guests?: GuestFrequency | null
          pets?: PetPreference | null
          smoking?: SmokingPreference | null
          work_from_home?: WorkFromHome | null
          noise_level?: NoiseLevel | null
          occupation?: string | null
          onboarding_complete?: boolean
          email_verified?: boolean
          phone_verified?: boolean
          school_id?: string | null
          student_type?: StudentType | null
          graduation_year?: number | null
          funding_sources?: FundingSource[]
          academic_term_start?: string | null
          academic_term_end?: string | null
          lease_duration_months?: number | null
          edu_email?: string | null
          edu_email_verified?: boolean
          student_id_verified?: boolean
          property_address?: string | null
          target_school_ids?: string[]
          preferred_student_types?: StudentType[]
          verification_requirements?: VerificationRequirement[]
          landlord_priorities?: LandlordPriority[]
          landlord_dealbreakers?: LandlordDealbreaker[]
          min_lease_months?: number | null
          max_lease_months?: number | null
          created_at?: string
          updated_at?: string
        }
      }
      houses: {
        Row: {
          id: string
          photos: string[]
          formatted_address: string
          city: string
          state: string
          zip_code: string
          latitude: number | null
          longitude: number | null
          property_type: PropertyType
          bedrooms: number
          bathrooms: number
          square_footage: number | null
          year_built: number | null
          lot_size: number | null
          subdivision: string | null
          pool: boolean
          garage: boolean
          garage_spaces: number | null
          cooling_type: CoolingType | null
          heating_type: HeatingType | null
          pet_friendly: boolean
          parking: boolean
          laundry: Laundry
          furnished: boolean
          rent: number
          deposit: number | null
          utilities: Utilities
          hoa_fee: number | null
          hoa_frequency: HoaFrequency | null
          available_date: string
          description: string | null
          lister_id: string
          lister_name: string | null
          lister_email: string | null
          lister_phone: string | null
          is_active: boolean
          // Campus-specific
          school_id: string | null
          distance_to_campus: number | null
          available_term: AcademicTerm | null
          available_year: number | null
          min_lease_months: number | null
          max_lease_months: number | null
          student_types_accepted: StudentType[]
          verification_required: VerificationRequirement[]
          landlord_dealbreakers: LandlordDealbreaker[]
          max_occupants: number | null
          ownership_deed_url: string | null
          ownership_title_record_url: string | null
          ownership_tax_records_url: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          photos?: string[]
          formatted_address: string
          city: string
          state: string
          zip_code: string
          latitude?: number | null
          longitude?: number | null
          property_type: PropertyType
          bedrooms: number
          bathrooms: number
          square_footage?: number | null
          year_built?: number | null
          lot_size?: number | null
          subdivision?: string | null
          pool?: boolean
          garage?: boolean
          garage_spaces?: number | null
          cooling_type?: CoolingType | null
          heating_type?: HeatingType | null
          pet_friendly?: boolean
          parking?: boolean
          laundry?: Laundry
          furnished?: boolean
          rent: number
          deposit?: number | null
          utilities?: Utilities
          hoa_fee?: number | null
          hoa_frequency?: HoaFrequency | null
          available_date: string
          description?: string | null
          lister_id: string
          lister_name?: string | null
          lister_email?: string | null
          lister_phone?: string | null
          is_active?: boolean
          ownership_deed_url?: string | null
          ownership_title_record_url?: string | null
          ownership_tax_records_url?: string | null
          school_id?: string | null
          distance_to_campus?: number | null
          available_term?: AcademicTerm | null
          available_year?: number | null
          min_lease_months?: number | null
          max_lease_months?: number | null
          student_types_accepted?: StudentType[]
          verification_required?: VerificationRequirement[]
          landlord_dealbreakers?: LandlordDealbreaker[]
          max_occupants?: number | null
          ownership_deed_url?: string | null
          ownership_title_record_url?: string | null
          ownership_tax_records_url?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          photos?: string[]
          formatted_address?: string
          city?: string
          state?: string
          zip_code?: string
          latitude?: number | null
          longitude?: number | null
          property_type?: PropertyType
          bedrooms?: number
          bathrooms?: number
          square_footage?: number | null
          year_built?: number | null
          lot_size?: number | null
          subdivision?: string | null
          pool?: boolean
          garage?: boolean
          garage_spaces?: number | null
          cooling_type?: CoolingType | null
          heating_type?: HeatingType | null
          pet_friendly?: boolean
          parking?: boolean
          laundry?: Laundry
          furnished?: boolean
          rent?: number
          deposit?: number | null
          utilities?: Utilities
          hoa_fee?: number | null
          hoa_frequency?: HoaFrequency | null
          available_date?: string
          description?: string | null
          lister_id?: string
          lister_name?: string | null
          lister_email?: string | null
          lister_phone?: string | null
          is_active?: boolean
          ownership_deed_url?: string | null
          ownership_title_record_url?: string | null
          ownership_tax_records_url?: string | null
          school_id?: string | null
          distance_to_campus?: number | null
          available_term?: AcademicTerm | null
          available_year?: number | null
          min_lease_months?: number | null
          max_lease_months?: number | null
          student_types_accepted?: StudentType[]
          verification_required?: VerificationRequirement[]
          landlord_dealbreakers?: LandlordDealbreaker[]
          max_occupants?: number | null
          created_at?: string
          updated_at?: string
        }
      }
      interest_matches: {
        Row: {
          id: string
          student_id: string
          landlord_id: string
          house_id: string
          stage: MatchStage
          student_swiped_at: string
          landlord_responded_at: string | null
          call_scheduled_at: string | null
          call_notes: string | null
          tour_completed_at: string | null
          tour_type: string | null
          application_submitted_at: string | null
          documents_signed_at: string | null
          declined_reason: string | null
          last_message_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          student_id: string
          landlord_id: string
          house_id: string
          stage?: MatchStage
          student_swiped_at?: string
          landlord_responded_at?: string | null
          call_scheduled_at?: string | null
          call_notes?: string | null
          tour_completed_at?: string | null
          tour_type?: string | null
          application_submitted_at?: string | null
          documents_signed_at?: string | null
          declined_reason?: string | null
          last_message_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          student_id?: string
          landlord_id?: string
          house_id?: string
          stage?: MatchStage
          student_swiped_at?: string
          landlord_responded_at?: string | null
          call_scheduled_at?: string | null
          call_notes?: string | null
          tour_completed_at?: string | null
          tour_type?: string | null
          application_submitted_at?: string | null
          documents_signed_at?: string | null
          declined_reason?: string | null
          last_message_at?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      swipe_limits: {
        Row: {
          id: string
          user_id: string
          date: string
          swipe_count: number
        }
        Insert: {
          id?: string
          user_id: string
          date?: string
          swipe_count?: number
        }
        Update: {
          id?: string
          user_id?: string
          date?: string
          swipe_count?: number
        }
      }
      swipe_actions: {
        Row: {
          id: string
          swiper_id: string
          target_id: string
          target_type: TargetType
          action: SwipeActionType
          created_at: string
        }
        Insert: {
          id?: string
          swiper_id: string
          target_id: string
          target_type: TargetType
          action: SwipeActionType
          created_at?: string
        }
        Update: {
          id?: string
          swiper_id?: string
          target_id?: string
          target_type?: TargetType
          action?: SwipeActionType
          created_at?: string
        }
      }
      saved_homes: {
        Row: {
          id: string
          house_id: string
          user_id: string
          saved_at: string
          contacted: boolean
          notes: string | null
        }
        Insert: {
          id?: string
          house_id: string
          user_id: string
          saved_at?: string
          contacted?: boolean
          notes?: string | null
        }
        Update: {
          id?: string
          house_id?: string
          user_id?: string
          saved_at?: string
          contacted?: boolean
          notes?: string | null
        }
      }
      matches: {
        Row: {
          id: string
          user1_id: string
          user2_id: string
          created_at: string
          last_message_at: string | null
        }
        Insert: {
          id?: string
          user1_id: string
          user2_id: string
          created_at?: string
          last_message_at?: string | null
        }
        Update: {
          id?: string
          user1_id?: string
          user2_id?: string
          created_at?: string
          last_message_at?: string | null
        }
      }
      messages: {
        Row: {
          id: string
          match_id: string
          interest_match_id: string | null
          sender_id: string
          content: string
          created_at: string
          read: boolean
        }
        Insert: {
          id?: string
          match_id: string
          interest_match_id?: string | null
          sender_id: string
          content: string
          created_at?: string
          read?: boolean
        }
        Update: {
          id?: string
          match_id?: string
          interest_match_id?: string | null
          sender_id?: string
          content?: string
          created_at?: string
          read?: boolean
        }
      }
      reports: {
        Row: {
          id: string
          reporter_id: string
          reported_id: string
          reported_type: ReportedType
          reason: string
          details: string | null
          created_at: string
          resolved: boolean
        }
        Insert: {
          id?: string
          reporter_id: string
          reported_id: string
          reported_type: ReportedType
          reason: string
          details?: string | null
          created_at?: string
          resolved?: boolean
        }
        Update: {
          id?: string
          reporter_id?: string
          reported_id?: string
          reported_type?: ReportedType
          reason?: string
          details?: string | null
          created_at?: string
          resolved?: boolean
        }
      }
      blocked_users: {
        Row: {
          id: string
          blocker_id: string
          blocked_id: string
          created_at: string
        }
        Insert: {
          id?: string
          blocker_id: string
          blocked_id: string
          created_at?: string
        }
        Update: {
          id?: string
          blocker_id?: string
          blocked_id?: string
          created_at?: string
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      check_mutual_match: {
        Args: {
          swiper: string
          target: string
        }
        Returns: boolean
      }
    }
    Enums: {
      looking_for: LookingFor
      cleanliness: Cleanliness
      sleep_schedule: SleepSchedule
      guest_frequency: GuestFrequency
      pet_preference: PetPreference
      smoking_preference: SmokingPreference
      work_from_home: WorkFromHome
      noise_level: NoiseLevel
      property_type: PropertyType
      cooling_type: CoolingType
      heating_type: HeatingType
      laundry: Laundry
      utilities: Utilities
      swipe_action_type: SwipeActionType
      target_type: TargetType
      reported_type: ReportedType
      hoa_frequency: HoaFrequency
      student_type: StudentType
      funding_source: FundingSource
      landlord_priority: LandlordPriority
      landlord_dealbreaker: LandlordDealbreaker
      verification_requirement: VerificationRequirement
      match_stage: MatchStage
      academic_term: AcademicTerm
      user_type: UserType
    }
  }
}

// Helper types for easier usage
export type Tables<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Row']
export type InsertTables<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Insert']
export type UpdateTables<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Update']

// Convenient type aliases
export type DbSchool = Tables<'schools'>
export type DbUser = Tables<'users'>
export type DbHouse = Tables<'houses'>
export type DbInterestMatch = Tables<'interest_matches'>
export type DbSwipeLimit = Tables<'swipe_limits'>
export type DbSwipeAction = Tables<'swipe_actions'>
export type DbSavedHome = Tables<'saved_homes'>
export type DbMatch = Tables<'matches'>
export type DbMessage = Tables<'messages'>
export type DbReport = Tables<'reports'>
export type DbBlockedUser = Tables<'blocked_users'>
