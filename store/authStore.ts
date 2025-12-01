import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface User {
  id: string;
  name: string;
  email: string;
  role: 'Admin' | 'Manager' | 'HR';
  hrPersonnelId: string;
  profileImage?: string;
  department: string;
}

interface AuthState {
  token: string | null;
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isInitialized: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
  setToken: (token: string) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      token: null,
      user: null,
      isAuthenticated: false,
      isLoading: false,
      isInitialized: false,

      setToken: (token: string) => {
        set({ token, isAuthenticated: !!token });
      },

      login: async (email: string, password: string) => {
        set({ isLoading: true });
        try {
          const response = await fetch('/api/auth/login', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ email, password }),
          });

          const data = await response.json();

          if (!response.ok) {
            throw new Error(data.error || 'Login failed');
          }

          set({
            token: data.token,
            user: data.user,
            isAuthenticated: true,
            isLoading: false,
          });
        } catch (error) {
          set({ isLoading: false });
          throw error;
        }
      },

      logout: async () => {
        const { token } = get();
        
        try {
          if (token) {
            await fetch('/api/auth/logout', {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${token}`,
              },
            });
          }
        } catch (error) {
          console.error('Logout error:', error);
        } finally {
          set({
            token: null,
            user: null,
            isAuthenticated: false,
          });
        }
      },

      checkAuth: async () => {
        const { token, user } = get();
        
        // Agar token hai aur user hai to pehle isAuthenticated set kar do
        if (token && user) {
          set({ isAuthenticated: true, isInitialized: true });
        }
        
        if (!token) {
          set({ isAuthenticated: false, user: null, isInitialized: true });
          return;
        }

        try {
          const response = await fetch('/api/auth/me', {
            headers: {
              'Authorization': `Bearer ${token}`,
            },
          });

          if (!response.ok) {
            throw new Error('Authentication failed');
          }

          const data = await response.json();
          
          if (data.authenticated && data.user) {
            set({ isAuthenticated: true, user: data.user, isInitialized: true });
          } else {
            set({ token: null, user: null, isAuthenticated: false, isInitialized: true });
          }
        } catch (error) {
          console.error('Auth check failed:', error);
          // Agar API fail ho to bhi token/user preserve rakh lo (offline support)
          if (token && user) {
            set({ isAuthenticated: true, isInitialized: true });
          } else {
            set({ token: null, user: null, isAuthenticated: false, isInitialized: true });
          }
        }
      },
    }),
    {
      name: 'hr-auth-storage',
      partialize: (state) => ({
        token: state.token,
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
      onRehydrateStorage: () => (state) => {
        // Jab store rehydrate ho to isAuthenticated set kar do
        if (state?.token && state?.user) {
          state.isAuthenticated = true;
        }
      },
    }
  )
);
