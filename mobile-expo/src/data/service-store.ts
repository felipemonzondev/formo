import { supabase } from '@/lib/supabase';
import type { Service } from '@/data/services';

export type PublishedService = Service & {
  ownerId: string;
  createdAt: string;
  avatarUrl: string | null;
};

type ServiceRow = {
  id: string;
  owner_id: string;
  name: string;
  profession: string;
  category: string;
  location: string;
  price: string | null;
  emoji: string;
  description: string;
  experience: string | null;
  availability: string | null;
  is_active: boolean;
  created_at: string;
  updated_at?: string;
};

type ProfileRow = {
  first_name: string | null;
  last_name: string | null;
  full_name: string | null;
  account_type: string | null;
};

type ProfileAvatarRow = {
  user_id: string;
  avatar_path: string;
};

const CATEGORY_EMOJIS: Record<string, string> = {
  Hogar: '🏠',
  Construcción: '🧱',
  Gastronomía: '🍽️',
  Belleza: '💇',
  Tecnología: '💻',
  Transporte: '🚗',
  Educación: '📚',
  Otros: '🛠️',
};

function getCategoryEmoji(category: string): string {
  return CATEGORY_EMOJIS[category] || '🛠️';
}

function mapService(
  row: ServiceRow,
  avatarUrl: string | null = null,
): PublishedService {
  return {
    id: row.id,
    name: row.name,
    profession: row.profession,
    category: row.category,
    location: row.location,
    rating: 'Nuevo',
    price: row.price || 'Consultar precio',
    emoji: row.emoji || getCategoryEmoji(row.category),
    featured: false,
    description: row.description || '',
    experience: row.experience || 'Experiencia no especificada',
    availability:
      row.availability || 'Consultar disponibilidad',
    ownerId: row.owner_id,
    createdAt: row.created_at,
    avatarUrl,
  };
}

// Obtiene los avatares públicos de los propietarios.
async function getAvatarUrls(
  userIds: string[],
): Promise<Map<string, string>> {
  const uniqueUserIds = [...new Set(userIds)].filter(Boolean);
  const avatarUrls = new Map<string, string>();

  if (uniqueUserIds.length === 0) {
    return avatarUrls;
  }

  try {
    const { data, error } = await supabase
      .from('profile_avatars')
      .select('user_id, avatar_path')
      .in('user_id', uniqueUserIds);

    if (error) {
      console.warn('No se pudieron cargar los avatares:', error);
      return avatarUrls;
    }

    const rows = (data || []) as ProfileAvatarRow[];

    for (const row of rows) {
      if (!row.avatar_path) continue;

      const { data: publicUrlData } = supabase.storage
        .from('profile-avatars')
        .getPublicUrl(row.avatar_path);

      if (publicUrlData?.publicUrl) {
        avatarUrls.set(row.user_id, publicUrlData.publicUrl);
      }
    }
  } catch (error) {
    console.warn('Error al obtener los avatares:', error);
  }

  return avatarUrls;
}

// Convierte publicaciones y les incorpora el avatar de su propietario.
async function mapServices(
  rows: ServiceRow[],
): Promise<PublishedService[]> {
  if (rows.length === 0) {
    return [];
  }

  const avatarUrls = await getAvatarUrls(
    rows.map((row) => row.owner_id),
  );

  return rows.map((row) =>
    mapService(row, avatarUrls.get(row.owner_id) || null),
  );
}

function mapChanges(
  changes: Partial<Omit<Service, 'id'>>,
): Record<string, string | boolean> {
  const payload: Record<string, string | boolean> = {};

  if (changes.name !== undefined) {
    payload.name = changes.name;
  }

  if (changes.profession !== undefined) {
    payload.profession = changes.profession;
  }

  if (changes.category !== undefined) {
    payload.category = changes.category;
    payload.emoji = getCategoryEmoji(changes.category);
  }

  if (changes.location !== undefined) {
    payload.location = changes.location;
  }

  if (changes.price !== undefined) {
    payload.price = changes.price;
  }

  if (changes.emoji !== undefined && changes.category === undefined) {
    payload.emoji = changes.emoji;
  }

  if (changes.description !== undefined) {
    payload.description = changes.description;
  }

  if (changes.experience !== undefined) {
    payload.experience = changes.experience;
  }

  if (changes.availability !== undefined) {
    payload.availability = changes.availability;
  }

  return payload;
}

async function getProviderProfile(
  userId: string,
): Promise<ProfileRow> {
  const { data, error } = await supabase
    .from('profiles')
    .select('first_name, last_name, full_name, account_type')
    .eq('id', userId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  const profile = data as ProfileRow | null;

  if (!profile) {
    throw new Error(
      'No encontramos tu perfil. Completá tu registro antes de publicar.',
    );
  }

  if (profile.account_type !== 'provider') {
    throw new Error(
      'Solo las cuentas de tipo proveedor pueden publicar servicios.',
    );
  }

  return profile;
}

function getProfileDisplayName(profile: ProfileRow): string {
  const firstName = profile.first_name?.trim() || '';
  const lastName = profile.last_name?.trim() || '';

  const fullName = `${firstName} ${lastName}`.trim();

  if (fullName) {
    return fullName;
  }

  if (profile.full_name?.trim()) {
    return profile.full_name.trim();
  }

  return 'Proveedor FORMO';
}

// Obtiene exclusivamente publicaciones reales y activas.
export async function getServices(): Promise<Service[]> {
  const { data, error } = await supabase
    .from('services')
    .select('*')
    .eq('is_active', true)
    .order('created_at', { ascending: false });

  if (error) {
    throw error;
  }

  return mapServices((data || []) as ServiceRow[]);
}

// Obtiene una publicación por su identificador.
export async function getService(
  id: string,
): Promise<Service | undefined> {
  const { data, error } = await supabase
    .from('services')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    throw error;
  }

  if (!data) {
    return undefined;
  }

  const results = await mapServices([data as ServiceRow]);

  return results[0];
}

// Obtiene las publicaciones del usuario autenticado.
export async function getMyServices(): Promise<PublishedService[]> {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) {
    throw authError;
  }

  if (!user || user.is_anonymous) {
    return [];
  }

  const { data, error } = await supabase
    .from('services')
    .select('*')
    .eq('owner_id', user.id)
    .order('created_at', { ascending: false });

  if (error) {
    throw error;
  }

  return mapServices((data || []) as ServiceRow[]);
}

// Crea una publicación en Supabase.
export async function createService(
  data: Omit<Service, 'id' | 'rating' | 'featured'>,
): Promise<PublishedService> {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) {
    throw authError;
  }

  if (!user || user.is_anonymous) {
    throw new Error(
      'Necesitás iniciar sesión con una cuenta registrada para publicar un servicio.',
    );
  }

  const profile = await getProviderProfile(user.id);
  const providerName = getProfileDisplayName(profile);

  const { data: created, error } = await supabase
    .from('services')
    .insert({
      owner_id: user.id,
      name: providerName,
      profession: data.profession.trim(),
      category: data.category,
      location: data.location.trim(),
      price: data.price.trim() || 'Consultar precio',
      emoji: getCategoryEmoji(data.category),
      description: data.description.trim(),
      experience:
        data.experience.trim() || 'Experiencia no especificada',
      availability:
        data.availability.trim() || 'Consultar disponibilidad',
      is_active: true,
    })
    .select('*')
    .single();

  if (error) {
    throw error;
  }

  const results = await mapServices([created as ServiceRow]);

  return results[0];
}

// Actualiza una publicación propia.
export async function updateService(
  id: string,
  changes: Partial<Omit<Service, 'id'>>,
): Promise<PublishedService> {
  const payload = mapChanges(changes);

  if (Object.keys(payload).length === 0) {
    throw new Error('No hay cambios para guardar.');
  }

  const { data, error } = await supabase
    .from('services')
    .update({
      ...payload,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select('*')
    .single();

  if (error) {
    throw error;
  }

  const results = await mapServices([data as ServiceRow]);

  return results[0];
}

// Elimina una publicación propia.
export async function deleteService(id: string): Promise<void> {
  const { data, error } = await supabase
    .from('services')
    .delete()
    .eq('id', id)
    .select('id')
    .maybeSingle();

  if (error) {
    throw error;
  }

  if (!data) {
    throw new Error(
      'No se encontró tu publicación o no tenés permiso para eliminarla.',
    );
  }
}