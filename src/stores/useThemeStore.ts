import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { ThemeMode } from '@/types/database';

interface ThemeState {
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      theme: 'original',
      setTheme: (theme) => {
        document.documentElement.setAttribute('data-theme', theme);
        set({ theme });
      },
    }),
    {
      name: 'bellaskin_react_theme_v1',
      onRehydrateStorage: () => (state) => {
        const theme = state?.theme ?? 'original';
        document.documentElement.setAttribute('data-theme', theme);
      },
    }
  )
);
