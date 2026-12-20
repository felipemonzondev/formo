
import { useEffect, useState } from 'react';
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
import { useAuth } from '@/contexts/auth-context';
import {
  createMarketPost,
  getMyBusinesses,
  type Business,
  type MarketMediaAsset,
  type MarketPostType,
} from '@/data/market-store';

const C = Colors.light;
const MAX_MEDIA_PER_POST = 10;
const MAX_TITLE_LENGTH = 120;
const MAX_DESCRIPTION_LENGTH = 2000;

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

export default function CreateMarketPostScreen() {
  const params = useLocalSearchParams<{
    businessId?: string | string[];
  }>();

  const businessId = Array.isArray(params.businessId)
    ? params.businessId[0]
    : params.businessId;

  const { loading: authLoading, isAuthenticated } = useAuth();

  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [selectedBusiness, setSelectedBusiness] = useState('');
  const [postType, setPostType] = useState<MarketPostType>('product');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [assets, setAssets] = useState<MarketMediaAsset[]>([]);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [pickingMedia, setPickingMedia] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadBusinesses() {
      if (authLoading) return;

      if (!isAuthenticated) {
        if (active) {
          setBusinesses([]);
          setLoading(false);
        }
        return;
      }

      setLoading(true);
      setLoadError(null);

      try {
        const result = await getMyBusinesses();

        if (!active) return;

        setBusinesses(result);

        if (
          businessId &&
          result.some((business) => business.id === businessId)
        ) {
          setSelectedBusiness(businessId);
        } else if (
          result.length === 1 &&
          !result.some((business) => business.id === selectedBusiness)
        ) {
          setSelectedBusiness(result[0].id);
        } else if (
          !result.some((business) => business.id === selectedBusiness)
        ) {
          setSelectedBusiness('');
        }
      } catch (error) {
        if (active) {
          setLoadError(
            error instanceof Error
              ? error.message
              : 'No se pudieron cargar tus comercios.',
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadBusinesses();

    return () => {
      active = false;
    };
  }, [
    authLoading,
    isAuthenticated,
    businessId,
    reloadKey,
  ]);

  async function pickMedia() {
    if (saving || pickingMedia) return;

    const remaining = MAX_MEDIA_PER_POST - assets.length;

    if (remaining <= 0) {
      Alert.alert(
        'Límite alcanzado',
        'Cada publicación permite como máximo 10 archivos entre fotos y videos.',
      );
      return;
    }

    try {
      setPickingMedia(true);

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

      setAssets((current) => {
        if (current.length + selected.length > MAX_MEDIA_PER_POST) {
          Alert.alert(
            'Demasiados archivos',
            'Cada publicación permite como máximo 10 archivos entre fotos y videos.',
          );
          return current;
        }

        return [...current, ...selected];
      });
    } catch (error) {
      Alert.alert(
        'Error',
        error instanceof Error
          ? error.message
          : 'No se pudieron seleccionar los archivos.',
      );
    } finally {
      setPickingMedia(false);
    }
  }

  function moveAsset(index: number, direction: -1 | 1) {
    if (saving || pickingMedia) return;

    const nextIndex = index + direction;

    if (nextIndex < 0 || nextIndex >= assets.length) return;

    setAssets((current) => {
      const copy = [...current];
      [copy[index], copy[nextIndex]] = [copy[nextIndex], copy[index]];
      return copy;
    });
  }

  function removeAsset(index: number) {
    if (saving || pickingMedia) return;

    setAssets((current) =>
      current.filter((_, itemIndex) => itemIndex !== index),
    );
  }

  async function handlePublish() {
    if (saving || pickingMedia) return;

    if (!isAuthenticated) {
      Alert.alert(
        'Iniciá sesión',
        'Necesitás una cuenta para publicar en Mercado.',
      );
      return;
    }

    if (!selectedBusiness) {
      Alert.alert(
        'Seleccioná un comercio',
        'Necesitás elegir dónde publicar.',
      );
      return;
    }

    const normalizedTitle = title.trim();
    const normalizedDescription = description.trim();

    if (normalizedTitle.length < 3) {
      Alert.alert(
        'Título demasiado corto',
        'El título debe tener al menos 3 caracteres.',
      );
      return;
    }

    if (normalizedTitle.length > MAX_TITLE_LENGTH) {
      Alert.alert(
        'Título demasiado largo',
        `El título admite un máximo de ${MAX_TITLE_LENGTH} caracteres.`,
      );
      return;
    }

    if (normalizedDescription.length > MAX_DESCRIPTION_LENGTH) {
      Alert.alert(
        'Descripción demasiado larga',
        `La descripción admite un máximo de ${MAX_DESCRIPTION_LENGTH} caracteres.`,
      );
      return;
    }

    let numericPrice: number | null = null;

    if (postType === 'product' && price.trim()) {
      const normalizedPrice = price.trim().replace(',', '.');

      if (!/^\d+(\.\d{1,2})?$/.test(normalizedPrice)) {
        Alert.alert(
          'Precio inválido',
          'Ingresá un precio válido con hasta dos decimales.',
        );
        return;
      }

      numericPrice = Number(normalizedPrice);

      if (!Number.isFinite(numericPrice) || numericPrice < 0) {
        Alert.alert('Precio inválido', 'Ingresá un precio válido.');
        return;
      }
    }

    if (assets.length > MAX_MEDIA_PER_POST) {
      Alert.alert(
        'Demasiados archivos',
        'Cada publicación permite como máximo 10 archivos.',
      );
      return;
    }

    try {
      setSaving(true);

      await createMarketPost(
        {
          business_id: selectedBusiness,
          post_type: postType,
          title: normalizedTitle,
          description: normalizedDescription,
          price: numericPrice,
          currency: 'ARS',
          is_available: true,
          status: 'published',
        },
        assets,
      );

      Alert.alert(
        'Publicación creada',
        'Ya está disponible en Mercado.',
        [
          {
            text: 'Continuar',
            onPress: () => router.replace('/market'),
          },
        ],
      );
    } catch (error) {
      Alert.alert(
        'No se pudo publicar',
        error instanceof Error
          ? error.message
          : 'Ocurrió un error inesperado.',
      );
    } finally {
      setSaving(false);
    }
  }

  if (authLoading || loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={C.primary} />
      </View>
    );
  }

  if (!isAuthenticated) {
    return (
      <View style={styles.center}>
        <Stack.Screen
          options={{ title: 'Crear publicación', headerShown: true }}
        />

        <Text style={styles.emptyTitle}>
          Necesitás una cuenta
        </Text>

        <Text style={styles.emptyText}>
          Iniciá sesión o creá una cuenta para publicar productos,
          promociones y novedades en Mercado.
        </Text>

        <TouchableOpacity
          style={styles.primaryButton}
          onPress={() => router.push('/register')}
        >
          <Text style={styles.primaryButtonText}>
            Crear cuenta
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryButton}
          onPress={() => router.push('/login')}
        >
          <Text style={styles.secondaryButtonText}>
            Iniciar sesión
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backButtonText}>
            Volver
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (loadError) {
    return (
      <View style={styles.center}>
        <Stack.Screen
          options={{ title: 'Crear publicación', headerShown: true }}
        />

        <Text style={styles.emptyTitle}>
          No pudimos cargar tus comercios
        </Text>

        <Text style={styles.emptyText}>
          {loadError}
        </Text>

        <TouchableOpacity
          style={styles.primaryButton}
          onPress={() => setReloadKey((current) => current + 1)}
        >
          <Text style={styles.primaryButtonText}>
            Reintentar
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backButtonText}>
            Volver
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (businesses.length === 0) {
    return (
      <View style={styles.center}>
        <Stack.Screen
          options={{ title: 'Crear publicación', headerShown: true }}
        />

        <Text style={styles.emptyTitle}>
          Primero necesitás un comercio
        </Text>

        <Text style={styles.emptyText}>
          Creá tu perfil comercial para empezar a publicar productos,
          promociones y novedades en Mercado.
        </Text>

        <TouchableOpacity
          style={styles.primaryButton}
          onPress={() => router.push('/business/create')}
        >
          <Text style={styles.primaryButtonText}>
            Crear comercio
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backButtonText}>
            Volver
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  const isBusy = saving || pickingMedia;

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Stack.Screen
        options={{ title: 'Nueva publicación', headerShown: true }}
      />

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.title}>
          Crear publicación
        </Text>

        <Text style={styles.subtitle}>
          Publicá un producto, una promoción o una novedad de tu comercio.
        </Text>

        <Text style={styles.label}>
          Comercio
        </Text>

        {businesses.map((business) => (
          <TouchableOpacity
            key={business.id}
            style={[
              styles.businessOption,
              selectedBusiness === business.id && styles.selectedOption,
              isBusy && styles.disabled,
            ]}
            onPress={() => setSelectedBusiness(business.id)}
            disabled={isBusy}
          >
            <Text
              style={[
                styles.businessOptionText,
                selectedBusiness === business.id &&
                  styles.selectedOptionText,
              ]}
            >
              {business.name}
            </Text>
          </TouchableOpacity>
        ))}

        <Text style={styles.label}>
          Tipo de publicación
        </Text>

        <View style={styles.typeRow}>
          {([
            ['product', 'Producto'],
            ['promotion', 'Promoción'],
            ['news', 'Novedad'],
          ] as [MarketPostType, string][]).map(([value, label]) => (
            <TouchableOpacity
              key={value}
              onPress={() => {
                setPostType(value);
                if (value !== 'product') setPrice('');
              }}
              disabled={isBusy}
              style={[
                styles.typeButton,
                postType === value && styles.typeSelected,
                isBusy && styles.disabled,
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

        <Text style={styles.label}>
          Título *
        </Text>

        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="Ej. Zapatillas deportivas"
          placeholderTextColor={C.textSecondary}
          style={styles.input}
          maxLength={MAX_TITLE_LENGTH}
          editable={!isBusy}
        />

        <Text style={styles.counter}>
          {title.length}/{MAX_TITLE_LENGTH}
        </Text>

        <Text style={styles.label}>
          Descripción
        </Text>

        <TextInput
          value={description}
          onChangeText={setDescription}
          placeholder="Describí el producto o la publicación"
          placeholderTextColor={C.textSecondary}
          multiline
          textAlignVertical="top"
          style={[styles.input, styles.multiline]}
          maxLength={MAX_DESCRIPTION_LENGTH}
          editable={!isBusy}
        />

        <Text style={styles.counter}>
          {description.length}/{MAX_DESCRIPTION_LENGTH}
        </Text>

        {postType === 'product' && (
          <>
            <Text style={styles.label}>
              Precio en pesos argentinos
            </Text>

            <TextInput
              value={price}
              onChangeText={setPrice}
              placeholder="Ej. 25000"
              placeholderTextColor={C.textSecondary}
              keyboardType="decimal-pad"
              style={styles.input}
              editable={!isBusy}
            />

            <Text style={styles.helper}>
              Podés dejarlo vacío si el precio no está definido.
            </Text>
          </>
        )}

        <View style={styles.mediaHeader}>
          <View style={styles.mediaHeaderText}>
            <Text style={styles.label}>
              Fotos y videos
            </Text>

            <Text style={styles.helper}>
              Podés combinar fotos y videos. Máximo 10 archivos.
              Te quedan {MAX_MEDIA_PER_POST - assets.length} disponibles.
            </Text>
          </View>

          <TouchableOpacity
            style={[
              styles.addMediaButton,
              (assets.length >= MAX_MEDIA_PER_POST || isBusy) &&
                styles.disabled,
            ]}
            onPress={pickMedia}
            disabled={assets.length >= MAX_MEDIA_PER_POST || isBusy}
          >
            {pickingMedia ? (
              <ActivityIndicator size="small" color={C.primary} />
            ) : (
              <Text style={styles.addMediaText}>
                + Agregar
              </Text>
            )}
          </TouchableOpacity>
        </View>

        {assets.map((asset, index) => {
          const isVideo =
            asset.type === 'video' ||
            asset.mimeType?.startsWith('video/');

          return (
            <View
              key={`${asset.uri}-${index}`}
              style={styles.mediaItem}
            >
              {isVideo ? (
                <SelectedVideo uri={asset.uri} />
              ) : (
                <Image
                  source={{ uri: asset.uri }}
                  style={styles.previewMedia}
                />
              )}

              <View style={styles.mediaControls}>
                <Text style={styles.mediaLabel}>
                  {isVideo ? 'Video' : 'Imagen'} {index + 1}
                </Text>

                <View style={styles.mediaButtons}>
                  <TouchableOpacity
                    style={[
                      styles.smallButton,
                      (index === 0 || isBusy) && styles.disabled,
                    ]}
                    onPress={() => moveAsset(index, -1)}
                    disabled={index === 0 || isBusy}
                  >
                    <Text style={styles.smallButtonText}>
                      ↑
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.smallButton,
                      (index === assets.length - 1 || isBusy) &&
                        styles.disabled,
                    ]}
                    onPress={() => moveAsset(index, 1)}
                    disabled={index === assets.length - 1 || isBusy}
                  >
                    <Text style={styles.smallButtonText}>
                      ↓
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.removeButton,
                      isBusy && styles.disabled,
                    ]}
                    onPress={() => removeAsset(index)}
                    disabled={isBusy}
                  >
                    <Text style={styles.removeButtonText}>
                      Quitar
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          );
        })}

        <TouchableOpacity
          style={[
            styles.primaryButton,
            isBusy && styles.disabled,
          ]}
          onPress={handlePublish}
          disabled={isBusy}
        >
          {saving ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.primaryButtonText}>
              Publicar
            </Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.cancelButton}
          onPress={() => router.back()}
          disabled={isBusy}
        >
          <Text style={styles.cancelButtonText}>
            Cancelar
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: C.background,
  },
  center: {
    flex: 1,
    backgroundColor: C.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
  },
  content: {
    padding: Spacing.four,
    paddingBottom: 48,
  },
  title: {
    fontSize: 25,
    fontWeight: '800',
    color: C.text,
  },
  subtitle: {
    color: C.textSecondary,
    lineHeight: 21,
    marginTop: 7,
    marginBottom: 24,
  },
  label: {
    color: C.text,
    fontWeight: '700',
    fontSize: 14,
    marginBottom: 8,
    marginTop: 15,
  },
  helper: {
    color: C.textSecondary,
    fontSize: 12,
    lineHeight: 18,
  },
  counter: {
    color: C.textSecondary,
    fontSize: 11,
    textAlign: 'right',
    marginTop: 5,
  },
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
  multiline: {
    minHeight: 100,
    paddingTop: 12,
  },
  businessOption: {
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: Radius.medium,
    padding: 13,
    marginBottom: 8,
    backgroundColor: C.backgroundElement,
  },
  selectedOption: {
    borderColor: C.primary,
    backgroundColor: C.backgroundSelected,
  },
  businessOptionText: {
    color: C.text,
    fontWeight: '600',
  },
  selectedOptionText: {
    color: C.primary,
  },
  typeRow: {
    flexDirection: 'row',
    gap: 7,
  },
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
  typeText: {
    color: C.textSecondary,
    fontWeight: '600',
    fontSize: 12,
  },
  typeSelectedText: {
    color: C.primary,
  },
  mediaHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 15,
    marginBottom: 10,
    gap: 12,
  },
  mediaHeaderText: {
    flex: 1,
  },
  addMediaButton: {
    backgroundColor: C.backgroundSelected,
    borderRadius: Radius.small,
    paddingHorizontal: 13,
    paddingVertical: 10,
    minWidth: 90,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addMediaText: {
    color: C.primary,
    fontWeight: '700',
  },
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
  mediaControls: {
    padding: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  mediaLabel: {
    color: C.text,
    fontWeight: '700',
    fontSize: 12,
  },
  mediaButtons: {
    flexDirection: 'row',
    gap: 6,
  },
  smallButton: {
    minWidth: 34,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.backgroundSelected,
    borderRadius: 7,
  },
  smallButtonText: {
    color: C.primary,
    fontWeight: '800',
  },
  removeButton: {
    backgroundColor: '#FCEAEA',
    paddingHorizontal: 10,
    justifyContent: 'center',
    borderRadius: 7,
  },
  removeButtonText: {
    color: C.danger,
    fontWeight: '700',
    fontSize: 12,
  },
  primaryButton: {
    minHeight: 52,
    borderRadius: Radius.medium,
    backgroundColor: C.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 24,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 16,
  },
  secondaryButton: {
    minHeight: 48,
    width: '100%',
    borderRadius: Radius.medium,
    borderWidth: 1,
    borderColor: C.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
  },
  secondaryButtonText: {
    color: C.primary,
    fontWeight: '700',
  },
  backButton: {
    padding: 14,
    marginTop: 8,
  },
  backButtonText: {
    color: C.textSecondary,
    fontWeight: '600',
  },
  cancelButton: {
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  cancelButtonText: {
    color: C.textSecondary,
    fontWeight: '600',
  },
  disabled: {
    opacity: 0.5,
  },
  emptyTitle: {
    color: C.text,
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
  },
  emptyText: {
    color: C.textSecondary,
    textAlign: 'center',
    lineHeight: 21,
    marginTop: 10,
  },
});
