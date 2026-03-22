// src/store/auth.store.ts
import { create } from "zustand";
import { devtools, persist } from "zustand/middleware";
import { apiClient } from "../lib/api";

export interface AuthUser {
  id: string;
  username: string;
  email: string;
  displayName: string | null;
  avatarUrl: string | null;
  isAdmin: boolean;
  isVerified: boolean;
  _count?: {
    raceLogs: number;
    reviews: number;
    following: number;
    followers: number;
  };
}

interface AuthState {
  user: AuthUser | null;
  loading: boolean;
  setUser: (user: AuthUser | null) => void;
  login: (loginId: string, password: string) => Promise<void>;
  register: (data: { username: string; email: string; password: string; displayName?: string }) => Promise<void>;
  logout: () => Promise<void>;
  fetchMe: () => Promise<void>;
}

export const useAuthStore = create<AuthState>()(
  devtools(
    persist(
      (set) => ({
        user: null,
        loading: false,

        setUser: (user) => set({ user }),

        login: async (loginId, password) => {
          set({ loading: true });
          try {
            const { data } = await apiClient.post("/auth/login", { login: loginId, password });
            set({ user: data.user });
          } finally {
            set({ loading: false });
          }
        },

        register: async (payload) => {
          set({ loading: true });
          try {
            const { data } = await apiClient.post("/auth/register", payload);
            set({ user: data.user });
          } finally {
            set({ loading: false });
          }
        },

        logout: async () => {
          await apiClient.post("/auth/logout");
          set({ user: null });
        },

        fetchMe: async () => {
          try {
            const { data } = await apiClient.get("/auth/me");
            set({ user: data.user });
          } catch {
            set({ user: null });
          }
        },
      }),
      {
        name: "pitlane-auth",
        partialize: (state) => ({ user: state.user }),
      }
    )
  )
);
