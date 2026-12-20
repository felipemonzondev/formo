
import { supabase } from '@/lib/supabase';

export type EventStatus =
  | 'draft'
  | 'published'
  | 'cancelled'
  | 'completed';

export type EventCurrency = 'ARS' | 'USD';

export type FormoEvent = {
  id: string;
  organizerId: string;
  organizerName: string;
  title: string;
  description: string;
  category: string;
  coverUrl: string | null;
  locationName: string;
  address: string;
  city: string;
  startsAt: string;
  endsAt: string;
  capacity: number | null;
  price: number;
  currency: EventCurrency;
  status: EventStatus;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  participantCount: number;
};

export type EventInput = {
  title: string;
  description: string;
  category: string;
  coverUrl?: string | null;
  locationName: string;
  address: string;
  city: string;
  startsAt: string;
  endsAt: string;
  capacity: number | null;
  price: number;
  currency: EventCurrency;
  status: EventStatus;
};

type EventRow = {
  id: string;
  organizer_id: string;
  title: string;
  description: string | null;
  category: string;
  cover_url: string | null;
  location_name: string;
  address: string;
  city: string;
  starts_at: string;
  ends_at: string;
  capacity: number | null;
  price: number | string;
  currency: EventCurrency;
  status: EventStatus;
  published_at: string | null;
  created_at: string;
  updated_at: string;
};

type ProfileRow = {
  id: string;
  first_name: string | null;
  last_name: string | null;
  full_name: string | null;
};

type ParticipantCountRow = {
  event_id: string;
  participant_count: number | string;
};

function getProfileName(profile?: ProfileRow): string {
  if (!profile) return 'Organizador FORMO';

  const firstName = profile.first_name?.trim() || '';
  const lastName = profile.last_name?.trim() || '';
  const fullName = `${firstName} ${lastName}`.trim();

  return fullName || profile.full_name?.trim() || 'Organizador FORMO';
}

async function getCurrentUserId(): Promise<string> {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error) throw error;

  if (!user) {
    throw new Error('Necesitás iniciar sesión para continuar.');
  }

  if (user.is_anonymous) {
    throw new Error(
      'Necesitás una cuenta registrada para gestionar eventos.',
    );
  }

  return user.id;
}

async function getOrganizerNames(
  organizerIds: string[],
): Promise<Map<string, string>> {
  const uniqueIds = [...new Set(organizerIds)];

  if (uniqueIds.length === 0) return new Map();

  const { data, error } = await supabase
    .from('profiles')
    .select('id, first_name, last_name, full_name')
    .in('id', uniqueIds);

  if (error) throw error;

  const profiles = (data || []) as ProfileRow[];

  return new Map(
    profiles.map((profile) => [
      profile.id,
      getProfileName(profile),
    ]),
  );
}

async function getParticipantCounts(
  eventIds: string[],
): Promise<Map<string, number>> {
  const uniqueIds = [...new Set(eventIds)];

  if (uniqueIds.length === 0) return new Map();

  const { data, error } = await supabase.rpc(
    'get_event_participant_counts',
    {
      p_event_ids: uniqueIds,
    },
  );

  if (error) throw error;

  const counts = new Map<string, number>();

  ((data || []) as ParticipantCountRow[]).forEach((row) => {
    counts.set(row.event_id, Number(row.participant_count) || 0);
  });

  return counts;
}

async function mapEvents(rows: EventRow[]): Promise<FormoEvent[]> {
  if (rows.length === 0) return [];

  const organizerIds = rows.map((row) => row.organizer_id);
  const eventIds = rows.map((row) => row.id);

  const [organizerNames, participantCounts] = await Promise.all([
    getOrganizerNames(organizerIds),
    getParticipantCounts(eventIds),
  ]);

  return rows.map((row) => ({
    id: row.id,
    organizerId: row.organizer_id,
    organizerName:
      organizerNames.get(row.organizer_id) || 'Organizador FORMO',
    title: row.title,
    description: row.description || '',
    category: row.category,
    coverUrl: row.cover_url,
    locationName: row.location_name,
    address: row.address,
    city: row.city,
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    capacity: row.capacity,
    price: Number(row.price) || 0,
    currency: row.currency,
    status: row.status,
    publishedAt: row.published_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    participantCount: participantCounts.get(row.id) || 0,
  }));
}

function validateEventInput(input: EventInput): void {
  if (!input.title?.trim() || input.title.trim().length < 3) {
    throw new Error('El título debe tener al menos 3 caracteres.');
  }

  if (input.title.trim().length > 120) {
    throw new Error('El título no puede superar los 120 caracteres.');
  }

  if ((input.description?.trim().length || 0) > 3000) {
    throw new Error('La descripción no puede superar los 3000 caracteres.');
  }

  if (!input.category?.trim() || input.category.trim().length > 60) {
    throw new Error('Seleccioná una categoría válida.');
  }

  if (!input.locationName?.trim()) {
    throw new Error('Ingresá el nombre del lugar del evento.');
  }

  if (input.locationName.trim().length > 150) {
    throw new Error('El nombre del lugar no puede superar los 150 caracteres.');
  }

  if (!input.city?.trim()) {
    throw new Error('Ingresá la ciudad del evento.');
  }

  if (input.city.trim().length > 100) {
    throw new Error('La ciudad no puede superar los 100 caracteres.');
  }

  if ((input.address?.trim().length || 0) > 200) {
    throw new Error('La dirección no puede superar los 200 caracteres.');
  }

  if (!input.startsAt || !input.endsAt) {
    throw new Error('Ingresá la fecha de inicio y finalización.');
  }

  const start = new Date(input.startsAt);
  const end = new Date(input.endsAt);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    throw new Error('Las fechas ingresadas no son válidas.');
  }

  if (end <= start) {
    throw new Error(
      'La fecha de finalización debe ser posterior al inicio.',
    );
  }

  if (!Number.isFinite(input.price) || input.price < 0) {
    throw new Error('Ingresá un precio válido.');
  }

  if (
    input.capacity !== null &&
    (!Number.isInteger(input.capacity) || input.capacity <= 0)
  ) {
    throw new Error('La capacidad debe ser un número entero mayor a cero.');
  }

  if (!['ARS', 'USD'].includes(input.currency)) {
    throw new Error('La moneda seleccionada no es válida.');
  }

  if (
    !['draft', 'published', 'cancelled', 'completed'].includes(input.status)
  ) {
    throw new Error('El estado del evento no es válido.');
  }

  if (input.coverUrl?.trim()) {
    try {
      const url = new URL(input.coverUrl.trim());

      if (url.protocol !== 'https:' && url.protocol !== 'http:') {
        throw new Error();
      }
    } catch {
      throw new Error('La URL de portada no es válida.');
    }
  }
}

function toDatabasePayload(input: EventInput) {
  return {
    title: input.title.trim(),
    description: input.description.trim(),
    category: input.category.trim(),
    cover_url: input.coverUrl?.trim() || null,
    location_name: input.locationName.trim(),
    address: input.address.trim(),
    city: input.city.trim(),
    starts_at: input.startsAt,
    ends_at: input.endsAt,
    capacity: input.capacity,
    price: input.price,
    currency: input.currency,
    status: input.status,
  };
}

function normalizeEventId(eventId: string): string {
  const normalized = eventId?.trim();

  if (!normalized) {
    throw new Error('El identificador del evento no es válido.');
  }

  return normalized;
}

export async function getEvents(): Promise<FormoEvent[]> {
  const { data, error } = await supabase
    .from('events')
    .select('*')
    .eq('status', 'published')
    .gt('ends_at', new Date().toISOString())
    .order('starts_at', { ascending: true });

  if (error) throw error;

  return mapEvents((data || []) as EventRow[]);
}

export async function getEvent(
  eventId: string,
): Promise<FormoEvent | undefined> {
  const id = normalizeEventId(eventId);

  const { data, error } = await supabase
    .from('events')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) throw error;
  if (!data) return undefined;

  const events = await mapEvents([data as EventRow]);
  return events[0];
}

export async function getMyEvents(): Promise<FormoEvent[]> {
  const userId = await getCurrentUserId();

  const { data, error } = await supabase
    .from('events')
    .select('*')
    .eq('organizer_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;

  return mapEvents((data || []) as EventRow[]);
}

export async function createEvent(
  input: EventInput,
): Promise<FormoEvent> {
  validateEventInput(input);

  const userId = await getCurrentUserId();
  const payload = toDatabasePayload(input);

  const { data, error } = await supabase
    .from('events')
    .insert({
      organizer_id: userId,
      ...payload,
      published_at:
        input.status === 'published' ? new Date().toISOString() : null,
    })
    .select('*')
    .single();

  if (error) throw error;

  const events = await mapEvents([data as EventRow]);
  return events[0];
}

export async function updateEvent(
  eventId: string,
  input: EventInput,
): Promise<FormoEvent> {
  validateEventInput(input);

  const id = normalizeEventId(eventId);
  const userId = await getCurrentUserId();

  const { data: current, error: currentError } = await supabase
    .from('events')
    .select('published_at, status')
    .eq('id', id)
    .eq('organizer_id', userId)
    .single();

  if (currentError) throw currentError;

  const payload = toDatabasePayload(input);

  const isBeingPublished =
    input.status === 'published' && current.status !== 'published';

  const { data, error } = await supabase
    .from('events')
    .update({
      ...payload,
      ...(isBeingPublished
        ? { published_at: new Date().toISOString() }
        : {}),
    })
    .eq('id', id)
    .eq('organizer_id', userId)
    .select('*')
    .single();

  if (error) throw error;

  const events = await mapEvents([data as EventRow]);
  return events[0];
}

export async function deleteEvent(eventId: string): Promise<void> {
  const id = normalizeEventId(eventId);
  const userId = await getCurrentUserId();

  const { data, error } = await supabase
    .from('events')
    .delete()
    .eq('id', id)
    .eq('organizer_id', userId)
    .select('id')
    .maybeSingle();

  if (error) throw error;

  if (!data) {
    throw new Error(
      'No se encontró el evento o no tenés permiso para eliminarlo.',
    );
  }
}

export async function registerForEvent(
  eventId: string,
): Promise<string> {
  const id = normalizeEventId(eventId);

  await getCurrentUserId();

  const { data, error } = await supabase.rpc(
    'register_for_event',
    { p_event_id: id },
  );

  if (error) throw error;

  return data as string;
}

export async function cancelEventRegistration(
  eventId: string,
): Promise<boolean> {
  const id = normalizeEventId(eventId);

  await getCurrentUserId();

  const { data, error } = await supabase.rpc(
    'cancel_event_registration',
    { p_event_id: id },
  );

  if (error) throw error;

  return Boolean(data);
}

export async function isRegisteredForEvent(
  eventId: string,
): Promise<boolean> {
  const id = normalizeEventId(eventId);

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) throw authError;
  if (!user || user.is_anonymous) return false;

  const { data, error } = await supabase
    .from('event_participants')
    .select('id')
    .eq('event_id', id)
    .eq('user_id', user.id)
    .maybeSingle();

  if (error) throw error;

  return Boolean(data);
}
