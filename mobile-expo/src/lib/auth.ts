
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Session, User } from '@supabase/supabase-js';

import { supabase } from '@/lib/supabase';

const AUTH_CALLBACK_URL = 'formo://auth/callback';
const PENDING_REGISTRATION_KEY = '@formo/pending-registration';

export type AccountType = 'customer' | 'provider';

export type AuthState = {
  session: Session | null;
  user: User | null;
  loading: boolean;
};

export type RegistrationData = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  accountType: AccountType;
};

type PendingRegistration = {
  firstName: string;
  lastName: string;
  phone: string;
  accountType: AccountType;
};

function validatePassword(password: string) {
  if (password.length < 8) {
    throw new Error('La contraseña debe tener al menos 8 caracteres.');
  }

  if (!/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
    throw new Error(
      'La contraseña debe incluir al menos una mayúscula y un número.',
    );
  }
}

export async function getCurrentSession(): Promise<Session | null> {
  const { data, error } = await supabase.auth.getSession();

  if (error) throw error;

  return data.session;
}

export async function getAccountType(
  userId: string,
): Promise<AccountType | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('account_type')
    .eq('id', userId)
    .maybeSingle();

  if (error) throw error;

  if (
    data?.account_type === 'customer' ||
    data?.account_type === 'provider'
  ) {
    return data.account_type;
  }

  return null;
}

export async function signInAsGuest() {
  const { data, error } = await supabase.auth.signInAnonymously();

  if (error) throw error;

  return data;
}

export async function signIn(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });

  if (error) throw error;

  return data;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();

  if (error) throw error;
}

export async function requestPasswordReset(email: string) {
  const normalizedEmail = email.trim().toLowerCase();

  if (!normalizedEmail) {
    throw new Error('Ingresá tu correo electrónico.');
  }

  const { data, error } = await supabase.auth.resetPasswordForEmail(
    normalizedEmail,
    {
      redirectTo: AUTH_CALLBACK_URL,
    },
  );

  if (error) throw error;

  return data;
}

export async function updateAccountPassword(password: string) {
  validatePassword(password);

  const { data, error } = await supabase.auth.updateUser({
    password,
  });

  if (error) throw error;

  return data;
}

export async function resendRegistrationConfirmation(email: string) {
  const normalizedEmail = email.trim().toLowerCase();

  if (!normalizedEmail) {
    throw new Error('Ingresá el correo electrónico del registro.');
  }

  const { data: sessionData, error: sessionError } =
    await supabase.auth.getSession();

  if (sessionError) throw sessionError;

  if (!sessionData.session?.user.is_anonymous) {
    throw new Error(
      'Necesitás mantener la sesión de invitado con la que comenzaste el registro para reenviar la confirmación.',
    );
  }

  const { data, error } = await supabase.auth.resend({
    type: 'email_change',
    email: normalizedEmail,
    options: {
      emailRedirectTo: AUTH_CALLBACK_URL,
    },
  });

  if (error) throw error;

  return data;
}

export async function linkGuestEmail(registration: RegistrationData) {
  const { data: sessionData, error: sessionError } =
    await supabase.auth.getSession();

  if (sessionError) throw sessionError;

  if (!sessionData.session?.user.is_anonymous) {
    throw new Error(
      'La sesión actual no es de invitado. Iniciá sesión o continuá como invitado antes de registrarte.',
    );
  }

  const firstName = registration.firstName.trim();
  const lastName = registration.lastName.trim();
  const email = registration.email.trim().toLowerCase();
  const phone = registration.phone.trim();

  if (!firstName || !lastName || !email || !phone) {
    throw new Error('Completá todos los datos del registro.');
  }

  if (
    registration.accountType !== 'customer' &&
    registration.accountType !== 'provider'
  ) {
    throw new Error('El tipo de cuenta seleccionado no es válido.');
  }

  const pendingRegistration: PendingRegistration = {
    firstName,
    lastName,
    phone,
    accountType: registration.accountType,
  };

  await AsyncStorage.setItem(
    PENDING_REGISTRATION_KEY,
    JSON.stringify(pendingRegistration),
  );

  const { data, error } = await supabase.auth.updateUser(
    {
      email,
      data: {
        first_name: firstName,
        last_name: lastName,
        full_name: `${firstName} ${lastName}`,
        phone,
      },
    },
    {
      emailRedirectTo: AUTH_CALLBACK_URL,
    },
  );

  if (error) throw error;

  return data;
}

export async function completePendingRegistration(
  password: string,
): Promise<AccountType> {
  validatePassword(password);

  const storedRegistration = await AsyncStorage.getItem(
    PENDING_REGISTRATION_KEY,
  );

  if (!storedRegistration) {
    throw new Error(
      'No encontramos los datos pendientes del registro en este dispositivo.',
    );
  }

  let parsedRegistration: unknown;

  try {
    parsedRegistration = JSON.parse(storedRegistration);
  } catch {
    throw new Error('Los datos pendientes del registro no son válidos.');
  }

  if (
    typeof parsedRegistration !== 'object' ||
    parsedRegistration === null
  ) {
    throw new Error('Los datos pendientes del registro no son válidos.');
  }

  const registration = parsedRegistration as Partial<PendingRegistration>;

  if (
    typeof registration.firstName !== 'string' ||
    !registration.firstName.trim() ||
    typeof registration.lastName !== 'string' ||
    !registration.lastName.trim() ||
    typeof registration.phone !== 'string' ||
    !registration.phone.trim() ||
    (registration.accountType !== 'customer' &&
      registration.accountType !== 'provider')
  ) {
    throw new Error('Los datos pendientes del registro están incompletos.');
  }

  const { data: userData, error: userError } =
    await supabase.auth.getUser();

  if (userError) throw userError;

  const user = userData.user;

  if (!user) {
    throw new Error('No hay una sesión autenticada.');
  }

  if (!user.email_confirmed_at) {
    throw new Error('Primero tenés que verificar tu correo electrónico.');
  }

  if (user.is_anonymous) {
    const { error: passwordError } = await supabase.auth.updateUser({
      password,
    });

    if (passwordError) throw passwordError;

    const { data: refreshedData, error: refreshError } =
      await supabase.auth.refreshSession();

    if (refreshError) throw refreshError;

    if (!refreshedData.session) {
      throw new Error('No pudimos actualizar tu sesión.');
    }
  }

  const { data: verifiedData, error: verifiedError } =
    await supabase.auth.getUser();

  if (verifiedError) throw verifiedError;

  const verifiedUser = verifiedData.user;

  if (!verifiedUser) {
    throw new Error('No pudimos recuperar tu cuenta.');
  }

  if (verifiedUser.is_anonymous) {
    throw new Error(
      'No pudimos convertir tu cuenta de invitado en una cuenta registrada.',
    );
  }

  if (!verifiedUser.email_confirmed_at) {
    throw new Error('El correo electrónico todavía no está confirmado.');
  }

  const { error: profileError } = await supabase.rpc(
    'complete_own_registration',
    {
      p_first_name: registration.firstName.trim(),
      p_last_name: registration.lastName.trim(),
      p_phone: registration.phone.trim(),
      p_account_type: registration.accountType,
    },
  );

  if (profileError) throw profileError;

  await AsyncStorage.removeItem(PENDING_REGISTRATION_KEY);

  return registration.accountType;
}

export function subscribeToAuthChanges(
  callback: (session: Session | null) => void,
) {
  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange((_event, session) => {
    callback(session);
  });

  return subscription;
}
