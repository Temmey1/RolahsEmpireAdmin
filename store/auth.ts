'use client';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface AuthStore {
  token: string | null;
  user: { id: string; email: string; name: string } | null;
  setAuth: (token: string, user: any) => void;
  logout: () => void;
  isAuthenticated: () => boolean;
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set, get) => ({
      token: null,
      user: null,
      setAuth: (token, user) => {
        localStorage.setItem('rolahsAdminToken', token);
        set({ token, user });
      },
      logout: () => {
        localStorage.removeItem('rolahsAdminToken');
        set({ token: null, user: null });
      },
      isAuthenticated: () => !!get().token,
    }),
    { name: 'rolahs-admin-auth', partialize: s => ({ token: s.token, user: s.user }) }
  )
);
