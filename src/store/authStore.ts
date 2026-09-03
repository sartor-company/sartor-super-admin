import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { RoleId } from '../types';
import { AUTH_KEY, authStorage } from './authStorage';

export interface AuthUser {
  _id: string;
  fullName: string;
  email: string;
  token: string;
  accountType: string;
  platformRole?: RoleId;
}

interface AuthState {
  user: AuthUser | null;
  token: string | null;
  rememberMe: boolean;
  /** Absolute session start (ms). Used with SESSION_MAX_AGE on the client. */
  loggedInAt: number | null;
  /** Last user interaction (ms). Persisted so the 3h idle logout survives tab closes/reloads. */
  lastActivityAt: number | null;
  setAuth: (user: AuthUser, rememberMe?: boolean) => void;
  touchActivity: () => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      rememberMe: false,
      loggedInAt: null,
      lastActivityAt: null,
      setAuth: (user, rememberMe = false) =>
        set({
          user,
          token: user.token,
          rememberMe,
          loggedInAt: Date.now(),
          lastActivityAt: Date.now(),
        }),
      touchActivity: () => set({ lastActivityAt: Date.now() }),
      logout: () =>
        set({
          user: null,
          token: null,
          rememberMe: false,
          loggedInAt: null,
          lastActivityAt: null,
        }),
    }),
    {
      name: AUTH_KEY,
      storage: createJSONStorage(() => authStorage),
      partialize: (s) => ({
        user: s.user,
        token: s.token,
        rememberMe: s.rememberMe,
        loggedInAt: s.loggedInAt,
        lastActivityAt: s.lastActivityAt,
      }),
    },
  ),
);
