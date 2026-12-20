import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { VideoView, useVideoPlayer } from 'expo-video';

import { Colors, Radius, Spacing } from '@/constants/theme';
import {
  getMarketPost,
  updateMarketPost,
  type MarketMedia,
  type MarketMediaAsset,
  type MarketPost,
  type MarketPostType,
} from '@/data/market-store';

const C = Colors.light;
const MAX_MEDIA_PER_POST = 10;

type ExistingMediaEntry = {
  key: string;
  kind: 'existing';
  media: MarketMedia;
};

type NewMediaEntry = {
  key: string;
  kind: 'new';
  asset: MarketMediaAsset;
};

type MediaEntry = ExistingMediaEntry | NewMediaEntry;

function SelectedVideo({ uri }: { uri: string }) {
  const player = useVideoPlayer(uri, (instance) => {
    instance.loop = true;
  });

  return (
    <VideoView
      player={player}
      style={styles.previewMedia}
      nativeControls
      contentFit="cover"
    />
  );
}

function isVideoAsset(asset: MarketMediaAsset) {
  return (
    asset.type === 'video' ||
    asset.mimeType?.toLowerCase().startsWith('video/') === true
  );
}

export default function EditMarketPostScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  const [post, setPost] = useState<MarketPost | null>(null);
  const [postType, setPostType] = useState<MarketPostType>('product');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [mediaEntries, setMediaEntries] = useState<MediaEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const newAssets = useMemo(
    () =>
      mediaEntries
        .filter((entry): entry is NewMediaEntry => entry.kind === 'new')
        .map((entry) => entry.asset),
    [mediaEntries],
  );

  useEffect(() => {
    let active = true;

    async function loadPost() {
      try {
        const result = await getMarketPost(id);

        if (!active) return;

        setPost(result);
        setPostType(result.post_type);
        setTitle(result.title);
        setDescription(result.description ?? '');
        setPrice(result.price === null ? '' : String(result.price));

        setMediaEntries(
          (result.media ?? []).map((media) => ({
            key: media.id,
            kind: 'existing' as const,
            media,
          })),
        );
      } catch (error) {
        Alert.alert(
          'Error',
          error instanceof Error
            ? error.message
            : 'No se pudo cargar la publicación.',
          [{ text: 'Volver', onPress: () => router.back() }],
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    loadPost();

    return () => {
      active = false;
    };
  }, [id]);

  async function pickMedia() {
    const remaining = MAX_MEDIA_PER_POST - mediaEntries.length;

    if (remaining <= 0) {
      Alert.alert(
        'Límite alcanzado',
        'Cada publicación permite como máximo 10 archivos entre fotos y videos.',
      );
      return;
    }

    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          'Permiso necesario',
          'Necesitamos acceso a tu galería para seleccionar fotos y videos.',
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images', 'videos'],
        allowsMultipleSelection: true,
        selectionLimit: remaining,
        quality: 0.85,
      });

      if (result.canceled || !result.assets?.length) return;

      const selected: MarketMediaAsset[] = result.assets.map((asset) => ({
        uri: asset.uri,
        type: asset.type,
        mimeType: asset.mimeType,
        fileName: asset.fileName,
        fileSize: asset.fileSize,
      }));

      if (mediaEntries.length + selected.length > MAX_MEDIA_PER_POST) {
        Alert.alert(
          'Demasiados archivos',
          'Cada publicación permite como máximo 10 archivos entre fotos y videos.',
        );
        return;
      }

      setMediaEntries((current) => [
        ...current,
        ...selected.map((asset, index) => ({
          key: `new-${Date.now()}-${index}-${Math.random()}`,
          kind: 'new' as const,
          asset,
        })),
      ]);
    } catch (error) {
      Alert.alert(
        'Error',
        error instanceof Error
          ? error.message
          : 'No se pudieron seleccionar los archivos.',
      );
    }
  }

  function moveMedia(index: number, direction: -1 | 1) {
    const nextIndex = index + direction;

    if (nextIndex < 0 || nextIndex >= mediaEntries.length) return;

    setMediaEntries((current) => {
      const copy = [...current];
      [copy[index], copy[nextIndex]] = [copy[nextIndex], copy[index]];
      return copy;
    });
  }

  function removeMedia(index: number) {
    setMediaEntries((current) =>
      current.filter((_, itemIndex) => itemIndex !== index),
    );
  }

  async function handleSave() {
    if (!post) return;

    if (!title.trim()) {
      Alert.alert('Falta el título', 'Ingresá un título para la publicación.');
      return;
    }

    let numericPrice: number | null = null;

    if (postType === 'product' && price.trim()) {
      numericPrice = Number(price.replace(',', '.'));

      if (!Number.isFinite(numericPrice) || numericPrice < 0) {
        Alert.alert('Precio inválido', 'Ingresá un precio válido.');
        return;
      }
    }

    const keepMediaIds = mediaEntries
      .filter(
        (entry): entry is ExistingMediaEntry => entry.kind === 'existing',
      )
      .map((entry) => entry.media.id);

    const newEntryIndexes = new Map<string, number>();
    let newIndex = 0;

    for (const entry of mediaEntries) {
      if (entry.kind === 'new') {
        newEntryIndexes.set(entry.key, newIndex);
        newIndex += 1;
      }
    }

    const mediaOrder = mediaEntries.map((entry) =>
      entry.kind === 'existing'
        ? entry.media.id
        : `new:${newEntryIndexes.get(entry.key)}`,
    );

    try {
      setSaving(true);

      await updateMarketPost(
        post.id,
        {
          post_type: postType,
          title: title.trim(),
          description,
          price: postType === 'product' ? numericPrice : null,
        },
        newAssets,
        {
          keepMediaIds,
          mediaOrder,
        },
      );

      Alert.alert(
        'Publicación actualizada',
        'Los cambios se guardaron correctamente.',
        [
          {
            text: 'Continuar',
            onPress: () => router.replace(`/market/${post.id}`),
          },
        ],
      );
    } catch (error) {
      Alert.alert(
        'No se pudo guardar',
        error instanceof Error
          ? error.message
          : 'Ocurrió un error al actualizar la publicación.',
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={C.primary} />
      </View>
    );
  }

  if (!post) {
    return (
      <View style={styles.center}>
        <Text style={styles.emptyTitle}>No encontramos la publicación</Text>
        <TouchableOpacity
          style={styles.primaryButton}
          onPress={() => router.back()}
        >
          <Text style={styles.primaryButtonText}>Volver</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Stack.Screen options={{ title: 'Editar publicación', headerShown: true }} />

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Editar publicación</Text>
        <Text style={styles.subtitle}>
          Modificá los datos y administrá las fotos y videos de tu publicación.
        </Text>

        <View style={styles.businessInfo}>
          <Text style={styles.businessLabel}>Comercio</Text>
          <Text style={styles.businessName}>
            {post.business?.name ?? 'Mi comercio'}
          </Text>
        </View>

        <Text style={styles.label}>Tipo de publicación</Text>
        <View style={styles.typeRow}>
          {([
            ['product', 'Producto'],
            ['promotion', 'Promoción'],
            ['news', 'Novedad'],
          ] as [MarketPostType, string][]).map(([value, label]) => (
            <TouchableOpacity
              key={value}
              onPress={() => setPostType(value)}
              style={[
                styles.typeButton,
                postType === value && styles.typeSelected,
              ]}
            >
              <Text
                style={[
                  styles.typeText,
                  postType === value && styles.typeSelectedText,
                ]}
              >
                {label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>Título *</Text>
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="Ej. Zapatillas deportivas"
          placeholderTextColor={C.textSecondary}
          style={styles.input}
        />

        <Text style={styles.label}>Descripción</Text>
        <TextInput
          value={description}
          onChangeText={setDescription}
          placeholder="Describí el producto o la publicación"
          placeholderTextColor={C.textSecondary}
          multiline
          textAlignVertical="top"
          style={[styles.input, styles.multiline]}
        />

        {postType === 'product' && (
          <>
            <Text style={styles.label}>Precio en pesos argentinos</Text>
            <TextInput
              value={price}
              onChangeText={setPrice}
              placeholder="Ej. 25000"
              placeholderTextColor={C.textSecondary}
              keyboardType="decimal-pad"
              style={styles.input}
            />
          </>
        )}

        <View style={styles.mediaHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Fotos y videos</Text>
            <Text style={styles.helper}>
              Podés agregar, quitar y reordenar. Máximo 10 archivos. Te quedan {MAX_MEDIA_PER_POST - mediaEntries.length} disponibles.
            </Text>
          </View>

          <TouchableOpacity
            style={styles.addMediaButton}
            onPress={pickMedia}
          >
            <Text style={styles.addMediaText}>+ Agregar</Text>
          </TouchableOpacity>
        </View>

        {mediaEntries.map((entry, index) => {
          const isVideo =
            entry.kind === 'existing'
              ? entry.media.media_type === 'video'
              : isVideoAsset(entry.asset);

          const uri =
            entry.kind === 'existing'
              ? entry.media.url ?? ''
              : entry.asset.uri;

          return (
            <View key={entry.key} style={styles.mediaItem}>
              {isVideo ? (
                uri ? (
                  <SelectedVideo uri={uri} />
                ) : (
                  <View style={styles.missingMedia}>
                    <Text style={styles.missingMediaText}>
                      No se pudo cargar la vista previa del video.
                    </Text>
                  </View>
                )
              ) : (
                <Image
                  source={{ uri }}
                  style={styles.previewMedia}
                  resizeMode="cover"
                />
              )}

              <View style={styles.mediaControls}>
                <View style={styles.mediaInfo}>
                  <Text style={styles.mediaLabel}>
                    {isVideo ? 'Video' : 'Imagen'} {index + 1}
                  </Text>
                  <Text style={styles.mediaOrigin}>
                    {entry.kind === 'existing' ? 'Archivo guardado' : 'Archivo nuevo'}
                  </Text>
                </View>

                <View style={styles.mediaButtons}>
                  <TouchableOpacity
                    style={[
                      styles.smallButton,
                      index === 0 && styles.buttonDisabled,
                    ]}
                    onPress={() => moveMedia(index, -1)}
                    disabled={index === 0}
                  >
                    <Text style={styles.smallButtonText}>↑</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.smallButton,
                      index === mediaEntries.length - 1 &&
                        styles.buttonDisabled,
                    ]}
                    onPress={() => moveMedia(index, 1)}
                    disabled={index === mediaEntries.length - 1}
                  >
                    <Text style={styles.smallButtonText}>↓</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.removeButton}
                    onPress={() => removeMedia(index)}
                  >
                    <Text style={styles.removeButtonText}>Quitar</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          );
        })}

        {mediaEntries.length === 0 && (
          <View style={styles.noMedia}>
            <Text style={styles.noMediaText}>
              Esta publicación no tiene fotos ni videos.
            </Text>
          </View>
        )}

        <TouchableOpacity
          style={[styles.primaryButton, saving && styles.disabled]}
          onPress={handleSave}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.primaryButtonText}>Guardar cambios</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.background },
  center: {
    flex: 1,
    backgroundColor: C.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
  },
  content: { padding: Spacing.four, paddingBottom: 48 },
  title: { fontSize: 25, fontWeight: '800', color: C.text },
  subtitle: {
    color: C.textSecondary,
    lineHeight: 21,
    marginTop: 7,
    marginBottom: 20,
  },
  businessInfo: {
    padding: 14,
    borderRadius: Radius.medium,
    backgroundColor: C.backgroundSelected,
    marginBottom: 8,
  },
  businessLabel: { color: C.textSecondary, fontSize: 12 },
  businessName: {
    color: C.text,
    fontWeight: '800',
    fontSize: 16,
    marginTop: 4,
  },
  label: {
    color: C.text,
    fontWeight: '700',
    fontSize: 14,
    marginBottom: 8,
    marginTop: 15,
  },
  helper: { color: C.textSecondary, fontSize: 12, lineHeight: 18 },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: Radius.medium,
    backgroundColor: C.backgroundElement,
    paddingHorizontal: 14,
    color: C.text,
    fontSize: 15,
  },
  multiline: { minHeight: 100, paddingTop: 12 },
  typeRow: { flexDirection: 'row', gap: 7 },
  typeButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: Radius.small,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.backgroundElement,
    alignItems: 'center',
  },
  typeSelected: {
    backgroundColor: C.backgroundSelected,
    borderColor: C.primary,
  },
  typeText: { color: C.textSecondary, fontWeight: '600', fontSize: 12 },
  typeSelectedText: { color: C.primary },
  mediaHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 15,
    marginBottom: 10,
  },
  addMediaButton: {
    backgroundColor: C.backgroundSelected,
    borderRadius: Radius.small,
    paddingHorizontal: 13,
    paddingVertical: 10,
  },
  addMediaText: { color: C.primary, fontWeight: '700' },
  mediaItem: {
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: Radius.medium,
    overflow: 'hidden',
    backgroundColor: C.backgroundElement,
    marginBottom: 12,
  },
  previewMedia: {
    width: '100%',
    height: 210,
    backgroundColor: '#111827',
  },
  missingMedia: {
    height: 130,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    backgroundColor: C.backgroundSelected,
  },
  missingMediaText: { color: C.textSecondary, textAlign: 'center' },
  mediaControls: {
    padding: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  mediaInfo: { flex: 1 },
  mediaLabel: { color: C.text, fontWeight: '700', fontSize: 12 },
  mediaOrigin: { color: C.textSecondary, fontSize: 10, marginTop: 3 },
  mediaButtons: { flexDirection: 'row', gap: 6 },
  smallButton: {
    minWidth: 34,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.backgroundSelected,
    borderRadius: 7,
  },
  smallButtonText: { color: C.primary, fontWeight: '800' },
  buttonDisabled: { opacity: 0.35 },
  removeButton: {
    backgroundColor: '#FCEAEA',
    paddingHorizontal: 10,
    justifyContent: 'center',
    borderRadius: 7,
  },
  removeButtonText: { color: C.danger, fontWeight: '700', fontSize: 12 },
  noMedia: {
    padding: 18,
    backgroundColor: C.backgroundElement,
    borderRadius: Radius.medium,
    borderWidth: 1,
    borderColor: C.border,
  },
  noMediaText: { color: C.textSecondary, textAlign: 'center' },
  primaryButton: {
    minHeight: 52,
    borderRadius: Radius.medium,
    backgroundColor: C.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 24,
  },
  primaryButtonText: { color: '#FFFFFF', fontWeight: '700', fontSize: 16 },
  disabled: { opacity: 0.65 },
  emptyTitle: {
    color: C.text,
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
  },
});

