// =============================================================================
// AUTH STORE – Zustand global state, now backed by real Express + SQLite API
// =============================================================================
import { create } from 'zustand';
import { authApi, setToken, clearToken, getToken } from '../lib/api';
import type { User, UserRole } from '../types';

interface AuthState {
  user: Omit<User, 'passwordHash'> | null;
  isLoading: boolean;
  error: string | null;
  initAuth: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string, role?: UserRole) => Promise<void>;
  logout: () => void;
  updateProfile: (updates: { name?: string; bio?: string }) => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isLoading: false,
  error: null,

  // Called on app startup – loads user from stored JWT
  initAuth: async () => {
    const token = getToken();
    if (!token) return;
    try {
      const user = await authApi.profile();
      // Map snake_case backend fields to camelCase
      set({ user: normalizeUser(user) });
    } catch {
      clearToken(); // token expired or invalid
      set({ user: null });
    }
  },

  login: async (email, password) => {
    set({ isLoading: true, error: null });
    try {
      const { token, user } = await authApi.login(email, password);
      setToken(token);
      set({ user: normalizeUser(user), isLoading: false });
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
      throw err;
    }
  },

  register: async (name, email, password, role = 'student') => {
    set({ isLoading: true, error: null });
    try {
      const { token, user } = await authApi.register(name, email, password, role);
      setToken(token);
      set({ user: normalizeUser(user), isLoading: false });
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
      throw err;
    }
  },

  logout: () => {
    clearToken();
    set({ user: null });
  },

  updateProfile: async (updates) => {
    set({ isLoading: true, error: null });
    try {
      const updated = await authApi.updateProfile(updates);
      set({ user: normalizeUser(updated), isLoading: false });
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
      throw err;
    }
  },

  clearError: () => set({ error: null }),
}));

// Convert backend snake_case to frontend camelCase User shape
function normalizeUser(u: any): Omit<User, 'passwordHash'> {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    bio: u.bio || '',
    isActive: u.isActive ?? !!u.is_active,
    createdAt: u.created_at || u.createdAt || new Date().toISOString(),
  };
}
