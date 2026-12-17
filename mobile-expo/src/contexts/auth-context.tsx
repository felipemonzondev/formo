
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';

import {
  getCurrentSession,
  signIn,
  signInAsGuest,
  signOut,
  signUp,
  linkGuestEmail,
  setAccountPassword,
  subscribeToAuthChanges,
} from '@/lib/auth';

type AuthContextValue = {
  session: Session | null;
  user: User | null;
  loading: boolean;
  isGuest: boolean;
  isAuthenticated: boolean;
  continueAsGuest: () => Promise<void>;
  register: (
    name: string,
    email: string,
    password: string,
  ) => Promise<void>;
  linkEmail: (name: string, email: string) => Promise<void>;
  completeGuestRegistration: (password: string) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(
  undefined,
);

export function AuthProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    const subscription = subscribeToAuthChanges((nextSession) => {
      if (mounted) {
        setSession(nextSession);
        setLoading(false);
      }
    });

    async function loadSession() {
      try {
        const currentSession = await getCurrentSession();

        if (mounted) {
          setSession(currentSession);
        }
      } catch (error) {
        console.error('Error al recuperar la sesión:', error);
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    loadSession();

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const continueAsGuest = useCallback(async () => {
    await signInAsGuest();
  }, []);

  const register = useCallback(
    async (name: string, email: string, password: string) => {
      await signUp(name, email, password);
    },
    [],
  );

  const linkEmail = useCallback(
    async (name: string, email: string) => {
      await linkGuestEmail(name, email);
    },
    [],
  );

  const completeGuestRegistration = useCallback(
    async (password: string) => {
      await setAccountPassword(password);
    },
    [],
  );

  const login = useCallback(async (email: string, password: string) => {
    await signIn(email, password);
  }, []);

  const logout = useCallback(async () => {
    await signOut();
  }, []);

  const user = session?.user ?? null;
  const isGuest = user?.is_anonymous === true;

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        loading,
        isGuest,
        isAuthenticated: !!user && !isGuest,
        continueAsGuest,
        register,
        linkEmail,
        completeGuestRegistration,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      'useAuth debe utilizarse dentro de AuthProvider.',
    );
  }

  return context;
}
