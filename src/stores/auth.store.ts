import { create } from "zustand";
import type { User } from "@/types";

interface AuthState {
  user: User | null;
  isHydrated: boolean;
  isLoading: boolean;
  setUser: (user: User | null) => void;
  setHydrated: (hydrated: boolean) => void;
  setLoading: (loading: boolean) => void;
  clearSession: () => void;
}

/**
 * Stores non-sensitive authenticated user metadata in memory only.
 * Credentials/JWTs remain exclusively in HttpOnly cookies managed by the backend API.
 */
export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isHydrated: false,
  isLoading: false,
  setUser: (user) => set({ user, isHydrated: true, isLoading: false }),
  setHydrated: (isHydrated) => set({ isHydrated }),
  setLoading: (isLoading) => set({ isLoading }),
  clearSession: () => set({ user: null, isHydrated: true, isLoading: false }),
}));
