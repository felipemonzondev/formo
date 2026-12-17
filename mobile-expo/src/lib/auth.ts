
import { supabase } from '@/lib/supabase';
import type { Session, User } from '@supabase/supabase-js';

const AUTH_CALLBACK_URL = 'formo://auth/callback';

export type AuthState = {
  session: Session | null;
  user: User | null;
  loading: boolean;
};

export async function getCurrentSession() {
  const { data, error } = await supabase.auth.getSession();

  if (error) throw error;

  return data.session;
}

export async function signInAsGuest() {
  const { data, error } = await supabase.auth.signInAnonymously();

  if (error) throw error;

  return data;
}

export async function signUp(
  name: string,
  email: string,
  password: string,
) {
  const { data, error } = await supabase.auth.signUp({
    email: email.trim().toLowerCase(),
    password,
    options: {
      data: {
        full_name: name.trim(),
      },
    },
  });

  if (error) throw error;

  return data;
}

export async function signIn(
  email: string,
  password: string,
) {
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

export async function linkGuestEmail(
  name: string,
  email: string,
) {
  const { data: sessionData, error: sessionError } =
    await supabase.auth.getSession();

  if (sessionError) throw sessionError;

  if (!sessionData.session?.user.is_anonymous) {
    throw new Error('La sesión actual no es de invitado.');
  }

  const { error: metadataError } = await supabase.auth.updateUser({
    data: {
      full_name: name.trim(),
    },
  });

  if (metadataError) throw metadataError;

  const { data, error } = await supabase.auth.updateUser(
    {
      email: email.trim().toLowerCase(),
    },
    {
      emailRedirectTo: AUTH_CALLBACK_URL,
    },
  );

  if (error) throw error;

  return data;
}

export async function setAccountPassword(password: string) {
  const { data: userData, error: userError } =
    await supabase.auth.getUser();

  if (userError) throw userError;

  if (!userData.user) {
    throw new Error('No hay una sesión activa.');
  }

  if (!userData.user.email_confirmed_at) {
    throw new Error('Primero tenés que verificar tu correo electrónico.');
  }

  const { error } = await supabase.auth.updateUser({
    password,
  });

  if (error) throw error;

  const { data, error: refreshError } =
    await supabase.auth.refreshSession();

  if (refreshError) throw refreshError;

  return data;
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
