import { File as ExpoFile } from 'expo-file-system';

import { supabase } from '@/lib/supabase';

const MEDIA_BUCKET = 'market-media';
const MAX_MEDIA_SIZE = 100 * 1024 * 1024;
const MAX_MEDIA_PER_POST = 10;
const SIGNED_URL_EXPIRES_IN = 24 * 60 * 60;

export type MarketPostType = 'product' | 'promotion' | 'news';
export type MarketPostStatus = 'draft' | 'published' | 'archived';
export type MarketMediaType = 'image' | 'video';

export type Business = {
  id: string;
  owner_id: string;
  name: string;
  description: string | null;
  category: string;
  address: string | null;
  city: string;
  phone: string | null;
  whatsapp: string | null;
  instagram: string | null;
  website: string | null;
  hours: string | null;
  logo_url: string | null;
  cover_url: string | null;
  logo_path: string | null;
  cover_path: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type MarketMedia = {
  id: string;
  post_id: string;
  media_type: MarketMediaType;
  storage_path: string;
  mime_type: string | null;
  file_size_bytes: number | null;
  sort_order: number;
  created_at: string;
  url?: string;
};

export type MarketPost = {
  id: string;
  business_id: string;
  post_type: MarketPostType;
  title: string;
  description: string | null;
  price: number | null;
  currency: string;
  is_available: boolean;
  status: MarketPostStatus;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  media?: MarketMedia[];
  business?: Business;
};

export type BusinessInput = {
  name: string;
  description?: string;
  category: string;
  address?: string;
  city?: string;
  phone?: string;
  whatsapp?: string;
  instagram?: string;
  website?: string;
  hours?: string;
  logo_url?: string;
  cover_url?: string;
};

export type BusinessImageAssets = {
  logo?: MarketMediaAsset | null;
  cover?: MarketMediaAsset | null;
};

export type MarketPostInput = {
  business_id: string;
  post_type: MarketPostType;
  title: string;
  description?: string;
  price?: number | null;
  currency?: string;
  is_available?: boolean;
  status?: MarketPostStatus;
};

export type MarketMediaAsset = {
  uri: string;
  type?: string | null;
  mimeType?: string | null;
  fileName?: string | null;
  fileSize?: number;
};

export type MarketPostMediaOptions = {
  keepMediaIds?: string[];
  mediaOrder?: string[];
};

const MIME_BY_EXTENSION: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  heic: 'image/heic',
  mp4: 'video/mp4',
  mov: 'video/quicktime',
  webm: 'video/webm',
};

const EXTENSION_BY_MIME: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/heic': 'heic',
  'video/mp4': 'mp4',
  'video/quicktime': 'mov',
  'video/webm': 'webm',
};

const ALLOWED_MIME_TYPES = new Set(Object.keys(EXTENSION_BY_MIME));

function throwIfError(error: { message: string } | null): void {
  if (error) {
    throw new Error(error.message);
  }
}

function getExtensionFromAsset(asset: MarketMediaAsset): string {
  const filename = asset.fileName ?? asset.uri.split('/').pop() ?? '';
  const cleanFilename = filename.split('?')[0].split('#')[0];
  const extension = cleanFilename.split('.').pop()?.toLowerCase() ?? '';

  if (/^[a-z0-9]{2,8}$/.test(extension) && extension !== cleanFilename) {
    return extension;
  }

  return '';
}

function getContentType(asset: MarketMediaAsset): string {
  const mime = asset.mimeType?.toLowerCase().split(';')[0].trim();

  if (mime && mime !== 'application/octet-stream') {
    return mime;
  }

  const extension = getExtensionFromAsset(asset);

  return MIME_BY_EXTENSION[extension] ?? '';
}

function getMediaType(asset: MarketMediaAsset): MarketMediaType {
  const contentType = getContentType(asset);

  if (contentType.startsWith('video/')) {
    return 'video';
  }

  return 'image';
}

function getFileExtension(asset: MarketMediaAsset): string {
  const contentType = getContentType(asset);

  return EXTENSION_BY_MIME[contentType] ?? '';
}

function validateMediaAsset(asset: MarketMediaAsset): void {
  if (!asset.uri?.trim()) {
    throw new Error('No se pudo identificar el archivo seleccionado.');
  }

  const contentType = getContentType(asset);

  if (!ALLOWED_MIME_TYPES.has(contentType)) {
    throw new Error(
      'El formato del archivo no está permitido. Usá JPG, PNG, WEBP, HEIC, MP4, MOV o WEBM.',
    );
  }

  const extension = getExtensionFromAsset(asset);
  const expectedExtension = EXTENSION_BY_MIME[contentType];

  if (
    extension &&
    MIME_BY_EXTENSION[extension] !== contentType
  ) {
    throw new Error(
      'La extensión del archivo no coincide con su formato real.',
    );
  }

  if (!expectedExtension) {
    throw new Error('No se pudo determinar el formato del archivo.');
  }

  if (
    asset.fileSize !== undefined &&
    (!Number.isFinite(asset.fileSize) ||
      asset.fileSize < 0 ||
      asset.fileSize > MAX_MEDIA_SIZE)
  ) {
    throw new Error('Cada archivo debe pesar como máximo 100 MB.');
  }

  if (
    asset.type &&
    asset.type !== 'image' &&
    asset.type !== 'video'
  ) {
    throw new Error('El tipo de archivo seleccionado no es válido.');
  }

  if (
    asset.type &&
    asset.type !== getMediaType(asset)
  ) {
    throw new Error(
      'El tipo de archivo no coincide con su formato.',
    );
  }
}

function validateActualFileSize(file: ExpoFile): void {
  if (
    typeof file.size === 'number' &&
    file.size > MAX_MEDIA_SIZE
  ) {
    throw new Error('Cada archivo debe pesar como máximo 100 MB.');
  }

  if (
    typeof file.size === 'number' &&
    file.size <= 0
  ) {
    throw new Error('El archivo seleccionado está vacío.');
  }
}

async function createSignedUrl(path: string): Promise<string> {
  const { data, error } = await supabase.storage
    .from(MEDIA_BUCKET)
    .createSignedUrl(path, SIGNED_URL_EXPIRES_IN);

  throwIfError(error);

  if (!data?.signedUrl) {
    throw new Error('No se pudo generar el enlace del archivo multimedia.');
  }

  return data.signedUrl;
}

async function withMediaUrls(media: MarketMedia[]): Promise<MarketMedia[]> {
  return Promise.all(
    media.map(async (item) => ({
      ...item,
      url: await createSignedUrl(item.storage_path),
    })),
  );
}

function getStoragePathFromPublicUrl(
  url: string | null,
): string | null {
  if (!url) return null;

  const marker = `/storage/v1/object/public/${MEDIA_BUCKET}/`;
  const index = url.indexOf(marker);

  if (index < 0) return null;

  const encodedPath = url.slice(index + marker.length);

  try {
    return decodeURIComponent(encodedPath);
  } catch {
    return encodedPath;
  }
}

async function withBusinessUrls(business: Business): Promise<Business> {
  const logoPath =
    business.logo_path ||
    getStoragePathFromPublicUrl(business.logo_url);

  const coverPath =
    business.cover_path ||
    getStoragePathFromPublicUrl(business.cover_url);

  const [logoUrl, coverUrl] = await Promise.all([
    logoPath
      ? createSignedUrl(logoPath)
      : Promise.resolve(business.logo_url),
    coverPath
      ? createSignedUrl(coverPath)
      : Promise.resolve(business.cover_url),
  ]);

  return {
    ...business,
    logo_path: logoPath,
    cover_path: coverPath,
    logo_url: logoUrl,
    cover_url: coverUrl,
  };
}

async function withBusinessesUrls(
  businesses: Business[],
): Promise<Business[]> {
  return Promise.all(businesses.map(withBusinessUrls));
}

async function withPostBusinessUrls(post: MarketPost): Promise<MarketPost> {
  if (!post.business) return post;

  return {
    ...post,
    business: await withBusinessUrls(post.business),
  };
}

async function withPostsBusinessUrls(
  posts: MarketPost[],
): Promise<MarketPost[]> {
  return Promise.all(posts.map(withPostBusinessUrls));
}

async function getCurrentUserId(): Promise<string> {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  throwIfError(error);

  if (!user || user.is_anonymous) {
    throw new Error(
      'Necesitás una cuenta registrada para administrar comercios.',
    );
  }

  return user.id;
}

async function ensureBusinessOwnership(
  businessId: string,
): Promise<Business> {
  const userId = await getCurrentUserId();

  const { data, error } = await supabase
    .from('businesses')
    .select('*')
    .eq('id', businessId)
    .eq('owner_id', userId)
    .single();

  throwIfError(error);

  if (!data) {
    throw new Error(
      'No tenés permisos para administrar este comercio.',
    );
  }

  return data as Business;
}

async function uploadBusinessImage(
  businessId: string,
  kind: 'logo' | 'cover',
  asset: MarketMediaAsset,
): Promise<{ path: string }> {
  validateMediaAsset(asset);

  if (getMediaType(asset) !== 'image') {
    throw new Error('El logo y la portada deben ser imágenes.');
  }

  const file = new ExpoFile(asset.uri);
  validateActualFileSize(file);

  const extension = getFileExtension(asset);

  if (!extension) {
    throw new Error('No se pudo determinar la extensión de la imagen.');
  }

  const filename = `${kind}-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 9)}.${extension}`;

  const path = `${businessId}/profile/${kind}/${filename}`;
  const arrayBuffer = await file.arrayBuffer();

  const { error } = await supabase.storage
    .from(MEDIA_BUCKET)
    .upload(path, arrayBuffer, {
      contentType: getContentType(asset),
      upsert: false,
    });

  throwIfError(error);

  return { path };
}

async function removeStorageFiles(paths: string[]): Promise<void> {
  const uniquePaths = [...new Set(paths.filter(Boolean))];

  if (uniquePaths.length === 0) return;

  const { error } = await supabase.storage
    .from(MEDIA_BUCKET)
    .remove(uniquePaths);

  throwIfError(error);
}

async function cleanupStorageFiles(paths: string[]): Promise<void> {
  try {
    await removeStorageFiles(paths);
  } catch (error) {
    console.error(
      'No se pudieron limpiar algunos archivos de Storage:',
      error,
    );
  }
}

// -----------------------------------------------------------------------------
// COMERCIOS
// -----------------------------------------------------------------------------

export async function getBusinesses(): Promise<Business[]> {
  const { data, error } = await supabase
    .from('businesses')
    .select('*')
    .eq('is_active', true)
    .order('created_at', { ascending: false });

  throwIfError(error);

  return withBusinessesUrls((data ?? []) as Business[]);
}

export async function getMyBusinesses(): Promise<Business[]> {
  const userId = await getCurrentUserId();

  const { data, error } = await supabase
    .from('businesses')
    .select('*')
    .eq('owner_id', userId)
    .order('created_at', { ascending: false });

  throwIfError(error);

  return withBusinessesUrls((data ?? []) as Business[]);
}

export async function getBusiness(
  businessId: string,
): Promise<Business> {
  if (!businessId?.trim()) {
    throw new Error('No encontramos el comercio solicitado.');
  }

  const { data, error } = await supabase
    .from('businesses')
    .select('*')
    .eq('id', businessId.trim())
    .maybeSingle();

  throwIfError(error);

  if (!data) {
    throw new Error('No encontramos el comercio solicitado.');
  }

  return withBusinessUrls(data as Business);
}

export async function createBusiness(
  input: BusinessInput,
  images: BusinessImageAssets = {},
): Promise<Business> {
  const userId = await getCurrentUserId();

  if (!input.name.trim()) {
    throw new Error('El comercio necesita un nombre.');
  }

  if (!input.category.trim()) {
    throw new Error('Seleccioná un rubro para el comercio.');
  }

  const { data, error } = await supabase
    .from('businesses')
    .insert({
      owner_id: userId,
      name: input.name.trim(),
      description: input.description?.trim() || null,
      category: input.category.trim(),
      address: input.address?.trim() || null,
      city: input.city?.trim() || 'Formosa',
      phone: input.phone?.trim() || null,
      whatsapp: input.whatsapp?.trim() || null,
      instagram: input.instagram?.trim() || null,
      website: input.website?.trim() || null,
      hours: input.hours?.trim() || null,
      logo_url: input.logo_url || null,
      cover_url: input.cover_url || null,
      logo_path: null,
      cover_path: null,
      is_active: true,
    })
    .select('*')
    .single();

  throwIfError(error);

  if (!data) {
    throw new Error('No se pudo crear el comercio.');
  }

  const business = data as Business;
  const uploadedPaths: string[] = [];

  try {
    const updates: Record<string, string | null> = {};

    if (images.logo) {
      const uploaded = await uploadBusinessImage(
        business.id,
        'logo',
        images.logo,
      );

      uploadedPaths.push(uploaded.path);
      updates.logo_path = uploaded.path;
      updates.logo_url = null;
    }

    if (images.cover) {
      const uploaded = await uploadBusinessImage(
        business.id,
        'cover',
        images.cover,
      );

      uploadedPaths.push(uploaded.path);
      updates.cover_path = uploaded.path;
      updates.cover_url = null;
    }

    if (Object.keys(updates).length === 0) {
      return withBusinessUrls(business);
    }

    const { data: updated, error: updateError } = await supabase
      .from('businesses')
      .update(updates)
      .eq('id', business.id)
      .eq('owner_id', userId)
      .select('*')
      .single();

    throwIfError(updateError);

    if (!updated) {
      throw new Error('No se pudieron guardar las imágenes del comercio.');
    }

    return withBusinessUrls(updated as Business);
  } catch (error) {
    const { error: deleteError } = await supabase
      .from('businesses')
      .delete()
      .eq('id', business.id)
      .eq('owner_id', userId);

    if (deleteError) {
      console.error(
        'No se pudo revertir la creación del comercio:',
        deleteError,
      );
    }

    await cleanupStorageFiles(uploadedPaths);

    throw error;
  }
}

export async function updateBusiness(
  businessId: string,
  input: Partial<BusinessInput>,
  images: BusinessImageAssets = {},
): Promise<Business> {
  const current = await ensureBusinessOwnership(businessId);
  const updates: Record<string, unknown> = {};

  if (input.name !== undefined) {
    if (!input.name.trim()) {
      throw new Error('El comercio necesita un nombre.');
    }

    updates.name = input.name.trim();
  }

  if (input.description !== undefined) {
    updates.description = input.description.trim() || null;
  }

  if (input.category !== undefined) {
    if (!input.category.trim()) {
      throw new Error('Seleccioná un rubro para el comercio.');
    }

    updates.category = input.category.trim();
  }

  if (input.address !== undefined) {
    updates.address = input.address.trim() || null;
  }

  if (input.city !== undefined) {
    updates.city = input.city.trim() || 'Formosa';
  }

  if (input.phone !== undefined) {
    updates.phone = input.phone.trim() || null;
  }

  if (input.whatsapp !== undefined) {
    updates.whatsapp = input.whatsapp.trim() || null;
  }

  if (input.instagram !== undefined) {
    updates.instagram = input.instagram.trim() || null;
  }

  if (input.website !== undefined) {
    updates.website = input.website.trim() || null;
  }

  if (input.hours !== undefined) {
    updates.hours = input.hours.trim() || null;
  }

  if (input.logo_url !== undefined) {
    updates.logo_url = input.logo_url || null;
  }

  if (input.cover_url !== undefined) {
    updates.cover_url = input.cover_url || null;
  }

  const uploadedPaths: string[] = [];
  const previousPaths: string[] = [];

  try {
    if (images.logo) {
      const uploaded = await uploadBusinessImage(
        businessId,
        'logo',
        images.logo,
      );

      uploadedPaths.push(uploaded.path);
      updates.logo_path = uploaded.path;
      updates.logo_url = null;

      const oldPath =
        current.logo_path ||
        getStoragePathFromPublicUrl(current.logo_url);

      if (oldPath) {
        previousPaths.push(oldPath);
      }
    }

    if (images.cover) {
      const uploaded = await uploadBusinessImage(
        businessId,
        'cover',
        images.cover,
      );

      uploadedPaths.push(uploaded.path);
      updates.cover_path = uploaded.path;
      updates.cover_url = null;

      const oldPath =
        current.cover_path ||
        getStoragePathFromPublicUrl(current.cover_url);

      if (oldPath) {
        previousPaths.push(oldPath);
      }
    }

    if (Object.keys(updates).length === 0) {
      return withBusinessUrls(current);
    }

    const { data, error } = await supabase
      .from('businesses')
      .update(updates)
      .eq('id', businessId)
      .eq('owner_id', current.owner_id)
      .select('*')
      .single();

    throwIfError(error);

    if (!data) {
      throw new Error('No se pudieron actualizar los datos del comercio.');
    }

    await cleanupStorageFiles(previousPaths);

    return withBusinessUrls(data as Business);
  } catch (error) {
    await cleanupStorageFiles(uploadedPaths);
    throw error;
  }
}

export async function setBusinessActive(
  businessId: string,
  isActive: boolean,
): Promise<void> {
  await ensureBusinessOwnership(businessId);

  const { data, error } = await supabase
    .from('businesses')
    .update({ is_active: isActive })
    .eq('id', businessId)
    .select('id')
    .maybeSingle();

  throwIfError(error);

  if (!data) {
    throw new Error('No se pudo actualizar el estado del comercio.');
  }
}

// -----------------------------------------------------------------------------
// CONSULTAS DE PUBLICACIONES
// -----------------------------------------------------------------------------

async function attachPostMedia(
  posts: MarketPost[],
): Promise<MarketPost[]> {
  if (posts.length === 0) return [];

  const postIds = posts.map((post) => post.id);

  const { data, error } = await supabase
    .from('market_post_media')
    .select('*')
    .in('post_id', postIds)
    .order('sort_order', { ascending: true });

  throwIfError(error);

  const media = await withMediaUrls((data ?? []) as MarketMedia[]);
  const postsWithBusiness = await withPostsBusinessUrls(posts);

  return postsWithBusiness.map((post) => ({
    ...post,
    media: media.filter((item) => item.post_id === post.id),
  }));
}

export async function getMarketPosts(options?: {
  businessId?: string;
  postType?: MarketPostType;
  search?: string;
}): Promise<MarketPost[]> {
  let query = supabase
    .from('market_posts')
    .select('*, business:businesses!inner(*)')
    .eq('status', 'published')
    .eq('business.is_active', true)
    .order('published_at', { ascending: false });

  if (options?.businessId) {
    query = query.eq('business_id', options.businessId);
  }

  if (options?.postType) {
    query = query.eq('post_type', options.postType);
  }

  if (options?.search?.trim()) {
    const search = options.search.trim().replace(/[%_,()]/g, '');

    if (search) {
      query = query.ilike('title', `%${search}%`);
    }
  }

  const { data, error } = await query;

  throwIfError(error);

  return attachPostMedia((data ?? []) as MarketPost[]);
}

export async function getMyMarketPosts(
  businessId?: string,
): Promise<MarketPost[]> {
  const userId = await getCurrentUserId();

  let query = supabase
    .from('market_posts')
    .select('*, business:businesses!inner(*)')
    .eq('business.owner_id', userId)
    .order('created_at', { ascending: false });

  if (businessId) {
    query = query.eq('business_id', businessId);
  }

  const { data, error } = await query;

  throwIfError(error);

  return attachPostMedia((data ?? []) as MarketPost[]);
}

export async function getMarketPost(
  postId: string,
): Promise<MarketPost> {
  const { data, error } = await supabase
    .from('market_posts')
    .select('*, business:businesses(*)')
    .eq('id', postId)
    .single();

  throwIfError(error);

  if (!data) {
    throw new Error('No encontramos la publicación solicitada.');
  }

  const post = await withPostBusinessUrls(data as MarketPost);

  const { data: mediaData, error: mediaError } = await supabase
    .from('market_post_media')
    .select('*')
    .eq('post_id', postId)
    .order('sort_order', { ascending: true });

  throwIfError(mediaError);

  return {
    ...post,
    media: await withMediaUrls((mediaData ?? []) as MarketMedia[]),
  };
}

// -----------------------------------------------------------------------------
// ALMACENAMIENTO MULTIMEDIA DE PUBLICACIONES
// -----------------------------------------------------------------------------

async function uploadPostMedia(
  businessId: string,
  postId: string,
  assets: MarketMediaAsset[],
  startingOrder = 0,
): Promise<MarketMedia[]> {
  if (assets.length === 0) return [];

  if (assets.length > MAX_MEDIA_PER_POST) {
    throw new Error('Cada publicación permite como máximo 10 archivos entre fotos y videos.');
  }

  const uploadedPaths: string[] = [];
  const insertedMedia: Omit<MarketMedia, 'id' | 'created_at'>[] = [];

  try {
    for (let index = 0; index < assets.length; index += 1) {
      const asset = assets[index];

      validateMediaAsset(asset);

      const mediaType = getMediaType(asset);
      const extension = getFileExtension(asset);

      if (!extension) {
        throw new Error(
          'No se pudo determinar la extensión de uno de los archivos.',
        );
      }

      const filename = `${Date.now()}-${index}-${Math.random()
        .toString(36)
        .slice(2, 9)}.${extension}`;

      const storagePath = `${businessId}/${postId}/${filename}`;
      const file = new ExpoFile(asset.uri);

      validateActualFileSize(file);

      const arrayBuffer = await file.arrayBuffer();

      const { error: uploadError } = await supabase.storage
        .from(MEDIA_BUCKET)
        .upload(storagePath, arrayBuffer, {
          contentType: getContentType(asset),
          upsert: false,
        });

      throwIfError(uploadError);

      uploadedPaths.push(storagePath);

      insertedMedia.push({
        post_id: postId,
        media_type: mediaType,
        storage_path: storagePath,
        mime_type: getContentType(asset),
        file_size_bytes: file.size ?? asset.fileSize ?? null,
        sort_order: startingOrder + index,
      });
    }

    const { data, error } = await supabase
      .from('market_post_media')
      .insert(insertedMedia)
      .select('*');

    throwIfError(error);

    if (!data || data.length !== insertedMedia.length) {
      throw new Error(
        'No se pudieron registrar todos los archivos multimedia.',
      );
    }

    return withMediaUrls(data as MarketMedia[]);
  } catch (error) {
    await cleanupStorageFiles(uploadedPaths);
    throw error;
  }
}

export async function createMarketPost(
  input: MarketPostInput,
  assets: MarketMediaAsset[] = [],
): Promise<MarketPost> {
  const userId = await getCurrentUserId();

  await ensureBusinessOwnership(input.business_id);

  if (assets.length > MAX_MEDIA_PER_POST) {
    throw new Error('Cada publicación permite como máximo 10 archivos entre fotos y videos.');
  }

  if (!input.title.trim()) {
    throw new Error('La publicación necesita un título.');
  }

  if (
    input.price !== undefined &&
    input.price !== null &&
    (!Number.isFinite(input.price) || input.price < 0)
  ) {
    throw new Error('El precio debe ser un número válido.');
  }

  const status = input.status ?? 'published';

  const { data, error } = await supabase
    .from('market_posts')
    .insert({
      business_id: input.business_id,
      post_type: input.post_type,
      title: input.title.trim(),
      description: input.description?.trim() || null,
      price: input.price ?? null,
      currency: input.currency ?? 'ARS',
      is_available: input.is_available ?? true,
      status,
      published_at:
        status === 'published'
          ? new Date().toISOString()
          : null,
    })
    .select('*')
    .single();

  throwIfError(error);

  if (!data) {
    throw new Error('No se pudo crear la publicación.');
  }

  const post = data as MarketPost;

  try {
    const media = await uploadPostMedia(
      input.business_id,
      post.id,
      assets,
    );

    return {
      ...post,
      media,
    };
  } catch (error) {
    const { error: rollbackError } = await supabase
      .from('market_posts')
      .delete()
      .eq('id', post.id)
      .eq('business_id', input.business_id);

    if (rollbackError) {
      console.error(
        'No se pudo revertir la publicación:',
        rollbackError,
      );
    }

    throw error;
  }
}

// -----------------------------------------------------------------------------
// EDICIÓN DE PUBLICACIONES Y ORDEN DE MEDIOS
// -----------------------------------------------------------------------------

export async function updateMarketPost(
  postId: string,
  input: Partial<Omit<MarketPostInput, 'business_id'>>,
  newAssets: MarketMediaAsset[] = [],
  mediaOptions: MarketPostMediaOptions = {},
): Promise<MarketPost> {
  await getCurrentUserId();

  const currentPost = await getMarketPost(postId);

  await ensureBusinessOwnership(currentPost.business_id);

  const currentMedia = currentPost.media ?? [];

  const keepMediaIds = mediaOptions.keepMediaIds
    ? [...mediaOptions.keepMediaIds]
    : currentMedia.map((item) => item.id);

  const currentIds = new Set(currentMedia.map((item) => item.id));

  if (keepMediaIds.some((id) => !currentIds.has(id))) {
    throw new Error(
      'La lista de archivos contiene elementos que no pertenecen a esta publicación.',
    );
  }

  if (new Set(keepMediaIds).size !== keepMediaIds.length) {
    throw new Error(
      'La lista de archivos contiene elementos duplicados.',
    );
  }

  if (keepMediaIds.length + newAssets.length > MAX_MEDIA_PER_POST) {
    throw new Error('Cada publicación permite como máximo 10 archivos entre fotos y videos.');
  }

  const removedMedia = currentMedia.filter(
    (item) => !keepMediaIds.includes(item.id),
  );

  const defaultOrder = [
    ...keepMediaIds,
    ...newAssets.map((_, index) => `new:${index}`),
  ];

  const requestedOrder = mediaOptions.mediaOrder
    ? [...mediaOptions.mediaOrder]
    : defaultOrder;

  const expectedTokens = new Set(defaultOrder);
  const requestedTokens = new Set(requestedOrder);

  if (
    requestedOrder.length !== defaultOrder.length ||
    requestedTokens.size !== requestedOrder.length ||
    requestedOrder.some((token) => !expectedTokens.has(token))
  ) {
    throw new Error(
      'El orden de los archivos multimedia no es válido.',
    );
  }

  if (input.title !== undefined && !input.title.trim()) {
    throw new Error('La publicación necesita un título.');
  }

  if (
    input.price !== undefined &&
    input.price !== null &&
    (!Number.isFinite(input.price) || input.price < 0)
  ) {
    throw new Error('El precio debe ser un número válido.');
  }

  const maxOrder = currentMedia.reduce(
    (maximum, item) => Math.max(maximum, item.sort_order),
    -1,
  );

  const uploadedMedia = await uploadPostMedia(
    currentPost.business_id,
    postId,
    newAssets,
    maxOrder + 1,
  );

  const mediaByToken = new Map<string, string>();

  for (const item of currentMedia) {
    if (keepMediaIds.includes(item.id)) {
      mediaByToken.set(item.id, item.id);
    }
  }

  uploadedMedia.forEach((item, index) => {
    mediaByToken.set(`new:${index}`, item.id);
  });

  const updates: Record<string, unknown> = {};

  if (input.post_type !== undefined) {
    updates.post_type = input.post_type;
  }

  if (input.title !== undefined) {
    updates.title = input.title.trim();
  }

  if (input.description !== undefined) {
    updates.description = input.description.trim() || null;
  }

  if (input.price !== undefined) {
    updates.price = input.price;
  }

  if (input.currency !== undefined) {
    updates.currency = input.currency;
  }

  if (input.is_available !== undefined) {
    updates.is_available = input.is_available;
  }

  if (input.status !== undefined && input.status !== currentPost.status) {
    updates.status = input.status;
    updates.published_at =
      input.status === 'published'
        ? new Date().toISOString()
        : null;
  }

  const previousOrders = currentMedia.map((item) => ({
    id: item.id,
    sort_order: item.sort_order,
  }));

  let postUpdated = false;

  try {
    for (let index = 0; index < requestedOrder.length; index += 1) {
      const token = requestedOrder[index];
      const mediaId = mediaByToken.get(token);

      if (!mediaId) {
        throw new Error(
          'No se pudo identificar un archivo multimedia.',
        );
      }

      const { data, error } = await supabase
        .from('market_post_media')
        .update({ sort_order: index })
        .eq('id', mediaId)
        .eq('post_id', postId)
        .select('id')
        .maybeSingle();

      throwIfError(error);

      if (!data) {
        throw new Error(
          'No se pudo actualizar el orden de los archivos.',
        );
      }
    }

    if (Object.keys(updates).length > 0) {
      const { data, error } = await supabase
        .from('market_posts')
        .update(updates)
        .eq('id', postId)
        .eq('business_id', currentPost.business_id)
        .select('id')
        .maybeSingle();

      throwIfError(error);

      if (!data) {
        throw new Error(
          'No se pudieron actualizar los datos de la publicación.',
        );
      }

      postUpdated = true;
    }
  } catch (error) {
    for (const previous of previousOrders) {
      try {
        await supabase
          .from('market_post_media')
          .update({ sort_order: previous.sort_order })
          .eq('id', previous.id)
          .eq('post_id', postId);
      } catch (restoreError) {
        console.error(
          'No se pudo restaurar el orden anterior:',
          restoreError,
        );
      }
    }

    if (postUpdated) {
      console.error(
        'La actualización de la publicación quedó parcialmente aplicada.',
      );
    }

    for (const item of uploadedMedia) {
      try {
        await deleteMarketMedia(item.id);
      } catch (cleanupError) {
        console.error(
          'No se pudo limpiar un archivo nuevo:',
          cleanupError,
        );
      }
    }

    throw error;
  }

  for (const item of removedMedia) {
    try {
      await deleteMarketMedia(item.id);
    } catch (cleanupError) {
      console.error(
        'No se pudo eliminar un archivo anterior:',
        cleanupError,
      );
    }
  }

  return getMarketPost(postId);
}

export async function setMarketPostStatus(
  postId: string,
  status: MarketPostStatus,
): Promise<void> {
  await getCurrentUserId();

  const post = await getMarketPost(postId);

  await ensureBusinessOwnership(post.business_id);

  const { data, error } = await supabase
    .from('market_posts')
    .update({
      status,
      published_at:
        status === 'published'
          ? new Date().toISOString()
          : null,
    })
    .eq('id', postId)
    .select('id')
    .maybeSingle();

  throwIfError(error);

  if (!data) {
    throw new Error(
      'No se pudo actualizar el estado de la publicación.',
    );
  }
}

export async function deleteMarketPost(
  postId: string,
): Promise<void> {
  await getCurrentUserId();

  const post = await getMarketPost(postId);

  await ensureBusinessOwnership(post.business_id);

  const { data: media, error: mediaError } = await supabase
    .from('market_post_media')
    .select('storage_path')
    .eq('post_id', postId);

  throwIfError(mediaError);

  const paths = (media ?? []).map(
    (item: { storage_path: string }) => item.storage_path,
  );

  const { data, error } = await supabase
    .from('market_posts')
    .delete()
    .eq('id', postId)
    .eq('business_id', post.business_id)
    .select('id')
    .maybeSingle();

  throwIfError(error);

  if (!data) {
    throw new Error('No se pudo eliminar la publicación.');
  }

  await cleanupStorageFiles(paths);
}

export async function deleteMarketMedia(
  mediaId: string,
): Promise<void> {
  await getCurrentUserId();

  const { data, error } = await supabase
    .from('market_post_media')
    .select('storage_path, post_id')
    .eq('id', mediaId)
    .single();

  throwIfError(error);

  if (!data) return;

  const post = await getMarketPost(data.post_id);

  await ensureBusinessOwnership(post.business_id);

  const { data: deleted, error: deleteError } = await supabase
    .from('market_post_media')
    .delete()
    .eq('id', mediaId)
    .select('id')
    .maybeSingle();

  throwIfError(deleteError);

  if (!deleted) {
    throw new Error('No se pudo eliminar el archivo multimedia.');
  }

  await removeStorageFiles([data.storage_path]);
}