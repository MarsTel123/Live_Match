'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  User,
  House,
  Roommate,
  Match,
  Message,
  SavedHome,
  UserPreferences,
  LifestylePreferences,
  LookingFor,
  UserType,
  LeaseContract,
} from '../types';

interface AppState {
  // Auth state
  isAuthenticated: boolean;
  currentUser: User | null;
  userType: UserType | null;
  
  // Onboarding state
  onboardingComplete: boolean;
  
  // Houses data
  houses: House[];
  savedHomes: SavedHome[];
  passedHouses: string[]; // IDs of passed houses
  
  // Roommates data
  roommates: Roommate[];
  likedRoommates: string[]; // IDs of roommates user liked
  passedRoommates: string[]; // IDs of passed roommates
  matches: Match[];
  
  // Messages
  messages: Message[];
  
  // Blocked users
  blockedUsers: string[];
  
  // Lease Contracts (landlord only)
  leaseContracts: LeaseContract[];
  
  // Actions
  setUser: (user: User | null) => void;
  setUserType: (userType: UserType) => void;
  updateUserPreferences: (preferences: Partial<UserPreferences>) => void;
  updateUserLifestyle: (lifestyle: Partial<LifestylePreferences>) => void;
  completeOnboarding: () => void;
  logout: () => void;
  
  // House actions
  setHouses: (houses: House[]) => void;
  saveHome: (houseId: string) => void;
  unsaveHome: (houseId: string) => void;
  passHouse: (houseId: string) => void;
  markHomeContacted: (houseId: string) => void;
  
  // Roommate actions
  setRoommates: (roommates: Roommate[]) => void;
  likeRoommate: (roommateId: string) => boolean;
  passRoommate: (roommateId: string) => void;
  addMatch: (match: Match) => void;
  
  // Message actions
  sendMessage: (matchId: string, content: string) => void;
  markMessagesRead: (matchId: string) => void;
  
  // Safety actions
  blockUser: (userId: string) => void;
  unblockUser: (userId: string) => void;
  
  // Lease Contract actions (landlord only)
  addLeaseContract: (contract: LeaseContract) => void;
  updateLeaseContract: (id: string, updates: Partial<LeaseContract>) => void;
  deleteLeaseContract: (id: string) => void;
  
  // Utility
  getUnseenHouses: () => House[];
  getUnseenRoommates: () => Roommate[];
  getSavedHousesList: () => House[];
  getMatchedRoommates: () => Roommate[];
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      // Initial state
      isAuthenticated: false,
      currentUser: null,
      userType: null,
      onboardingComplete: false,
      houses: [],
      savedHomes: [],
      passedHouses: [],
      roommates: [],
      likedRoommates: [],
      passedRoommates: [],
      matches: [],
      messages: [],
      blockedUsers: [],
      leaseContracts: [],

      // Auth actions
      setUser: (user) => set({ currentUser: user, isAuthenticated: !!user }),
      
      setUserType: (userType) => set({ userType }),
      
      updateUserPreferences: (preferences) => set((state) => ({
        currentUser: state.currentUser ? {
          ...state.currentUser,
          preferences: { ...state.currentUser.preferences, ...preferences },
        } : null,
      })),
      
      updateUserLifestyle: (lifestyle) => set((state) => ({
        currentUser: state.currentUser ? {
          ...state.currentUser,
          lifestyle: { ...state.currentUser.lifestyle, ...lifestyle } as LifestylePreferences,
        } : null,
      })),
      
      completeOnboarding: () => set({ onboardingComplete: true }),
      
      logout: () => set({
        isAuthenticated: false,
        currentUser: null,
        userType: null,
        onboardingComplete: false,
        savedHomes: [],
        passedHouses: [],
        likedRoommates: [],
        passedRoommates: [],
        matches: [],
        messages: [],
        leaseContracts: [],
      }),

      // House actions
      setHouses: (houses) => set({ houses }),
      
      saveHome: (houseId) => set((state) => ({
        savedHomes: [
          ...state.savedHomes,
          {
            id: `saved-${Date.now()}`,
            houseId,
            userId: state.currentUser?.id || '',
            savedAt: new Date().toISOString(),
            contacted: false,
          },
        ],
      })),
      
      unsaveHome: (houseId) => set((state) => ({
        savedHomes: state.savedHomes.filter((s) => s.houseId !== houseId),
      })),
      
      passHouse: (houseId) => set((state) => ({
        passedHouses: [...state.passedHouses, houseId],
      })),
      
      markHomeContacted: (houseId) => set((state) => ({
        savedHomes: state.savedHomes.map((s) =>
          s.houseId === houseId ? { ...s, contacted: true } : s
        ),
      })),

      // Roommate actions
      setRoommates: (roommates) => set({ roommates }),
      
      likeRoommate: (roommateId) => {
        set((state) => ({
          likedRoommates: [...state.likedRoommates, roommateId],
        }));
        // In real app, check if mutual match here
        // For now, simulate 50% match rate
        if (Math.random() > 0.5) {
          const state = get();
          const newMatch: Match = {
            id: `match-${Date.now()}`,
            usersIds: [state.currentUser?.id || '', roommateId],
            createdAt: new Date().toISOString(),
          };
          set((state) => ({
            matches: [...state.matches, newMatch],
          }));
          return true; // It's a match!
        }
        return false;
      },
      
      passRoommate: (roommateId) => set((state) => ({
        passedRoommates: [...state.passedRoommates, roommateId],
      })),
      
      addMatch: (match) => set((state) => ({
        matches: [...state.matches, match],
      })),

      // Message actions
      sendMessage: (matchId, content) => set((state) => ({
        messages: [
          ...state.messages,
          {
            id: `msg-${Date.now()}`,
            matchId,
            senderId: state.currentUser?.id || '',
            content,
            createdAt: new Date().toISOString(),
            read: false,
          },
        ],
        matches: state.matches.map((m) =>
          m.id === matchId ? { ...m, lastMessageAt: new Date().toISOString() } : m
        ),
      })),
      
      markMessagesRead: (matchId) => set((state) => ({
        messages: state.messages.map((m) =>
          m.matchId === matchId && m.senderId !== state.currentUser?.id
            ? { ...m, read: true }
            : m
        ),
      })),

      // Safety actions
      blockUser: (userId) => set((state) => ({
        blockedUsers: [...state.blockedUsers, userId],
        matches: state.matches.filter((m) => !m.usersIds.includes(userId)),
      })),
      
      unblockUser: (userId) => set((state) => ({
        blockedUsers: state.blockedUsers.filter((id) => id !== userId),
      })),

      // Lease Contract actions
      addLeaseContract: (contract) => set((state) => ({
        leaseContracts: [...state.leaseContracts, contract],
      })),
      
      updateLeaseContract: (id, updates) => set((state) => ({
        leaseContracts: state.leaseContracts.map((c) =>
          c.id === id ? { ...c, ...updates, updatedAt: new Date().toISOString() } : c
        ),
      })),
      
      deleteLeaseContract: (id) => set((state) => ({
        leaseContracts: state.leaseContracts.filter((c) => c.id !== id),
      })),

      // Utility functions
      getUnseenHouses: () => {
        const state = get();
        const seenIds = [
          ...state.savedHomes.map((s) => s.houseId),
          ...state.passedHouses,
        ];
        return state.houses.filter((h) => !seenIds.includes(h.id));
      },
      
      getUnseenRoommates: () => {
        const state = get();
        const seenIds = [
          ...state.likedRoommates,
          ...state.passedRoommates,
          ...state.blockedUsers,
        ];
        return state.roommates.filter((r) => !seenIds.includes(r.id));
      },
      
      getSavedHousesList: () => {
        const state = get();
        const savedIds = state.savedHomes.map((s) => s.houseId);
        return state.houses.filter((h) => savedIds.includes(h.id));
      },
      
      getMatchedRoommates: () => {
        const state = get();
        const matchedIds = state.matches.flatMap((m) => 
          m.usersIds.filter((id) => id !== state.currentUser?.id)
        );
        return state.roommates.filter((r) => matchedIds.includes(r.id));
      },
    }),
    {
      name: 'livematch-storage',
      partialize: (state) => ({
        isAuthenticated: state.isAuthenticated,
        currentUser: state.currentUser,
        userType: state.userType,
        onboardingComplete: state.onboardingComplete,
        savedHomes: state.savedHomes,
        passedHouses: state.passedHouses,
        likedRoommates: state.likedRoommates,
        passedRoommates: state.passedRoommates,
        matches: state.matches,
        messages: state.messages,
        blockedUsers: state.blockedUsers,
        leaseContracts: state.leaseContracts,
      }),
    }
  )
);

// Helper to generate unique IDs
export const generateId = () => `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
