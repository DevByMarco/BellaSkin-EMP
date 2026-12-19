import { create } from 'zustand';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type { Profile } from '@/types/database';

const LOCAL_SESSION_KEY = 'bellaskin_react_demo_session_v1';

interface AuthState {
  user: Profile | null;
  initialized: boolean;
  loading: boolean;
  authModalOpen: boolean;
  authModalForCheckout: boolean;
  onAuthSuccessCallback: (() => void) | null;

  openAuthModal: (options?: { forCheckout?: boolean; onSuccess?: () => void }) => void;
  closeAuthModal: () => void;
  initialize: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<{ ok: boolean; error?: string; profile?: Profile }>;
  signUp: (data: {
    fullName: string;
    email: string;
    department: string;
    password: string;
  }) => Promise<{ ok: boolean; error?: string; needsEmailConfirmation?: boolean }>;
  updateProfile: (data: {
    fullName: string;
    department: string;
    phone?: string;
    taxId?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  signOut: () => Promise<void>;
  demoLogin: (role: 'cliente' | 'admin') => void;
}

function translateAuthError(message?: string): string {
  const m = (message ?? '').toLowerCase();
  if (m.includes('email not confirmed')) {
    return 'Tu correo aún no ha sido confirmado. Revisa tu bandeja de entrada o desactiva "Confirm email" en Supabase Auth.';
  }
  if (m.includes('invalid login credentials')) {
    return 'Correo o contraseña incorrectos.';
  }
  if (m.includes('user already registered')) {
    return 'Este correo ya está registrado. Inicia sesión con tu contraseña.';
  }
  if (m.includes('password should be at least')) {
    return 'La contraseña debe tener al menos 6 caracteres.';
  }
  return message || 'No se pudo completar la operación.';
}

async function fetchSupabaseProfile(userId: string, fallbackEmail?: string): Promise<Profile | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (error || !data) {
    if (!fallbackEmail) return null;
    return {
      id: userId,
      full_name: fallbackEmail.split('@')[0] || 'Cliente BellaSkin',
      email: fallbackEmail,
      department: 'Santa Cruz',
      role: 'cliente',
    };
  }
  return data as Profile;
}

let authSubscribed = false;

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  initialized: false,
  loading: false,
  authModalOpen: false,
  authModalForCheckout: false,
  onAuthSuccessCallback: null,

  openAuthModal: (options) =>
    set({
      authModalOpen: true,
      authModalForCheckout: Boolean(options?.forCheckout),
      onAuthSuccessCallback: options?.onSuccess ?? null,
    }),

  closeAuthModal: () =>
    set({
      authModalOpen: false,
      authModalForCheckout: false,
      onAuthSuccessCallback: null,
    }),

  initialize: async () => {
    if (!isSupabaseConfigured || !supabase) {
      try {
        const raw = localStorage.getItem(LOCAL_SESSION_KEY);
        const parsed = raw ? (JSON.parse(raw) as Profile) : null;
        set({ user: parsed, initialized: true });
      } catch {
        set({ user: null, initialized: true });
      }
      return;
    }

    const { data } = await supabase.auth.getSession();
    const sessionUser = data.session?.user;
    if (sessionUser) {
      const profile = await fetchSupabaseProfile(sessionUser.id, sessionUser.email ?? '');
      set({ user: profile, initialized: true });
    } else {
      set({ user: null, initialized: true });
    }

    if (!authSubscribed) {
      authSubscribed = true;
      supabase.auth.onAuthStateChange(async (_event, session) => {
        if (session?.user) {
          const profile = await fetchSupabaseProfile(session.user.id, session.user.email ?? '');
          set({ user: profile });
        } else {
          set({ user: null });
        }
      });
    }
  },

  signIn: async (email, password) => {
    const cleanEmail = email.trim().toLowerCase();
    set({ loading: true });

    if (!isSupabaseConfigured || !supabase) {
      const isAdmin = cleanEmail === 'admin@bellaskin.com';
      const rawName = cleanEmail.split('@')[0].replace(/[._-]+/g, ' ');
      const prettyName = rawName.replace(/\b\w/g, (c) => c.toUpperCase()) || 'Cliente BellaSkin';
      const profile: Profile = {
        id: isAdmin ? '00000000-0000-4000-8000-000000000001' : `demo-${cleanEmail}`,
        full_name: isAdmin ? 'Admin BellaSkin' : prettyName,
        email: cleanEmail,
        department: 'Santa Cruz',
        role: isAdmin ? 'admin' : 'cliente',
      };
      localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(profile));
      const cb = get().onAuthSuccessCallback;
      set({ user: profile, loading: false, authModalOpen: false, onAuthSuccessCallback: null });
      cb?.();
      return { ok: true, profile };
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });

    if (error || !data.user) {
      set({ loading: false });
      return { ok: false, error: translateAuthError(error?.message) };
    }

    const profile = await fetchSupabaseProfile(data.user.id, data.user.email ?? cleanEmail);
    const cb = get().onAuthSuccessCallback;
    set({ user: profile, loading: false, authModalOpen: false, onAuthSuccessCallback: null });
    cb?.();
    return { ok: true, profile: profile ?? undefined };
  },

  signUp: async ({ fullName, email, department, password }) => {
    const cleanEmail = email.trim().toLowerCase();
    set({ loading: true });

    if (!isSupabaseConfigured || !supabase) {
      const profile: Profile = {
        id: `demo-${Date.now()}`,
        full_name: fullName.trim(),
        email: cleanEmail,
        department,
        role: cleanEmail === 'admin@bellaskin.com' ? 'admin' : 'cliente',
      };
      localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(profile));
      const cb = get().onAuthSuccessCallback;
      set({ user: profile, loading: false, authModalOpen: false, onAuthSuccessCallback: null });
      cb?.();
      return { ok: true };
    }

    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        data: {
          full_name: fullName.trim(),
          department,
        },
      },
    });

    if (error) {
      set({ loading: false });
      return { ok: false, error: translateAuthError(error.message) };
    }

    if (data.session?.user) {
      const profile = await fetchSupabaseProfile(data.session.user.id, cleanEmail);
      const cb = get().onAuthSuccessCallback;
      set({ user: profile, loading: false, authModalOpen: false, onAuthSuccessCallback: null });
      cb?.();
      return { ok: true };
    }

    set({ loading: false, authModalOpen: false });
    return { ok: true, needsEmailConfirmation: true };
  },

  updateProfile: async ({ fullName, department, phone, taxId }) => {
    const current = get().user;
    if (!current) return { ok: false, error: 'Sin sesión activa.' };

    if (!isSupabaseConfigured || !supabase) {
      const updated: Profile = {
        ...current,
        full_name: fullName.trim(),
        department,
        phone: phone ?? current.phone,
        tax_id: taxId ?? current.tax_id,
      };
      localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(updated));
      set({ user: updated });
      return { ok: true };
    }

    const { data, error } = await supabase
      .from('profiles')
      .update({
        full_name: fullName.trim(),
        department,
        phone: phone ?? current.phone ?? '',
        tax_id: taxId ?? current.tax_id ?? '',
      })
      .eq('id', current.id)
      .select('*')
      .single();

    if (error) return { ok: false, error: error.message };
    set({ user: data as Profile });
    return { ok: true };
  },

  signOut: async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    } else {
      localStorage.removeItem(LOCAL_SESSION_KEY);
    }
    set({ user: null });
  },

  demoLogin: (role) => {
    const profile: Profile =
      role === 'admin'
        ? {
            id: '00000000-0000-4000-8000-000000000001',
            full_name: 'Admin BellaSkin',
            email: 'admin@bellaskin.com',
            department: 'Santa Cruz',
            role: 'admin',
          }
        : {
            id: '00000000-0000-4000-8000-000000000002',
            full_name: 'Marco Justiniano',
            email: 'marco@bellaskin.com',
            department: 'Santa Cruz',
            role: 'cliente',
          };

    localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(profile));
    const cb = get().onAuthSuccessCallback;
    set({ user: profile, authModalOpen: false, onAuthSuccessCallback: null });
    cb?.();
  },
}));
