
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
  completePendingRegistration,
  getAccountType,
  getCurrentSession,
  signIn,
  signInAsGuest,
  signOut,
  linkGuestEmail,
  subscribeToAuthChanges,
  type AccountType,
  type RegistrationData,
} from '@/lib/auth';

import { supabase } from '@/lib/supabase';

type AuthContextValue = {
  session: Session | null;
  user: User | null;
  loading: boolean;
  isGuest: boolean;
  isAuthenticated: boolean;
  accountType: AccountType | null;
  continueAsGuest: () => Promise<void>;
  register: (data: RegistrationData) => Promise<void>;
  linkEmail: (data: RegistrationData) => Promise<void>;
  completeRegistration: (password: string) => Promise<void>;
  changeAccountType: (type: AccountType) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(
  undefined,
);

type AccountTypeState = {
  userId: string;
  type: AccountType | null;
};

export function AuthProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [accountTypeState, setAccountTypeState] =
    useState<AccountTypeState | null>(null);

  const user = session?.user ?? null;
  const isGuest = user?.is_anonymous === true;

  // El tipo solo se expone si pertenece al usuario de la sesión actual.
  const accountType =
    user && accountTypeState?.userId === user.id
      ? accountTypeState.type
      : null;

  // Recuperar y observar los cambios de autenticación.
  useEffect(() => {
    let mounted = true;
    let authEventReceived = false;

    const subscription = subscribeToAuthChanges((nextSession) => {
      if (!mounted) return;

      authEventReceived = true;

      setSession(nextSession);
      setLoading(false);
    });

    async function loadSession() {
      try {
        const currentSession = await getCurrentSession();

        // Evitamos que una consulta inicial tardía sobrescriba
        // una sesión recibida mediante un evento de autenticación.
        if (mounted && !authEventReceived) {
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

  // Recuperar el tipo de cuenta del usuario autenticado.
  useEffect(() => {
    let mounted = true;

    async function loadAccountType() {
      if (!user || isGuest) {
        return;
      }

      try {
        const type = await getAccountType(user.id);

        if (mounted) {
          setAccountTypeState({
            userId: user.id,
            type,
          });
        }
      } catch (error) {
        console.error(
          'Error al recuperar el tipo de cuenta:',
          error,
        );

        if (mounted) {
          setAccountTypeState({
            userId: user.id,
            type: null,
          });
        }
      }
    }

    loadAccountType();

    return () => {
      mounted = false;
    };
  }, [user?.id, isGuest]);

  // Continuar como invitado.
  const continueAsGuest = useCallback(async () => {
    await signInAsGuest();
  }, []);

  // Registrar una cuenta vinculando el correo al usuario invitado.
  const register = useCallback(
    async (data: RegistrationData) => {
      await linkGuestEmail(data);
    },
    [],
  );

  // Vincular un correo a una cuenta invitada existente.
  const linkEmail = useCallback(
    async (data: RegistrationData) => {
      await linkGuestEmail(data);
    },
    [],
  );

  // Completar el registro después de verificar el correo.
  const completeRegistration = useCallback(
    async (password: string) => {
      const type = await completePendingRegistration(password);

      const currentSession = await getCurrentSession();

      setSession(currentSession);

      if (currentSession?.user) {
        setAccountTypeState({
          userId: currentSession.user.id,
          type,
        });
      } else {
        setAccountTypeState(null);
      }
    },
    [],
  );

  // Cambiar el tipo de cuenta mediante la función segura de Supabase.
  const changeAccountType = useCallback(
    async (type: AccountType) => {
      if (!user || isGuest) {
        throw new Error(
          'Necesitás una cuenta registrada para cambiar el tipo de cuenta.',
        );
      }

      const { error } = await supabase.rpc(
        'set_own_account_type',
        {
          p_account_type: type,
        },
      );

      if (error) throw error;

      setAccountTypeState({
        userId: user.id,
        type,
      });
    },
    [user, isGuest],
  );

  // Iniciar sesión.
  const login = useCallback(
    async (email: string, password: string) => {
      await signIn(email, password);
    },
    [],
  );

  // Cerrar sesión.
  const logout = useCallback(async () => {
    setAccountTypeState(null);
    await signOut();
  }, []);

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        loading,
        isGuest,
        isAuthenticated: !!user && !isGuest,
        accountType,
        continueAsGuest,
        register,
        linkEmail,
        completeRegistration,
        changeAccountType,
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
