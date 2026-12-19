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
import {
  createMarketPost,
  getMyBusinesses,
  type Business,
  type MarketMediaAsset,
  type MarketPostType,
} from '@/data/market-store';

const C = Colors.light;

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
  const { businessId } = useLocalSearchParams<{ businessId?: string }>();

  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [selectedBusiness, setSelectedBusiness] = useState('');
  const [postType, setPostType] = useState<MarketPostType>('product');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [assets, setAssets] = useState<MarketMediaAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadBusinesses() {
      try {
        const result = await getMyBusinesses();

        if (!active) return;

        setBusinesses(result);

        if (businessId && result.some((item) => item.id === businessId)) {
          setSelectedBusiness(businessId);
        } else if (result.length === 1) {
          setSelectedBusiness(result[0].id);
        }
      } catch (error) {
        Alert.alert(
          'Error',
          error instanceof Error ? error.message : 'No se pudieron cargar tus comercios.',
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    loadBusinesses();

    return () => {
      active = false;
    };
  }, [businessId]);

  async function pickMedia() {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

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
        selectionLimit: 0,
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

      setAssets((current) => [...current, ...selected]);
    } catch (error) {
      Alert.alert(
        'Error',
        error instanceof Error ? error.message : 'No se pudieron seleccionar los archivos.',
      );
    }
  }

  function moveAsset(index: number, direction: -1 | 1) {
    const nextIndex = index + direction;

    if (nextIndex < 0 || nextIndex >= assets.length) return;

    setAssets((current) => {
      const copy = [...current];
      [copy[index], copy[nextIndex]] = [copy[nextIndex], copy[index]];
      return copy;
    });
  }

  function removeAsset(index: number) {
    setAssets((current) => current.filter((_, itemIndex) => itemIndex !== index));
  }

  async function handlePublish() {
    if (!selectedBusiness) {
      Alert.alert('Seleccioná un comercio', 'Necesitás elegir dónde publicar.');
      return;
    }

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

    try {
      setSaving(true);

      await createMarketPost(
        {
          business_id: selectedBusiness,
          post_type: postType,
          title,
          description,
          price: numericPrice,
          currency: 'ARS',
          is_available: true,
          status: 'published',
        },
        assets,
      );

      Alert.alert('Publicación creada', 'Ya está disponible en Mercado.', [
        { text: 'Continuar', onPress: () => router.replace('/market') },
      ]);
    } catch (error) {
      Alert.alert(
        'No se pudo publicar',
        error instanceof Error ? error.message : 'Ocurrió un error inesperado.',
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

  if (businesses.length === 0) {
    return (
      <View style={styles.center}>
        <Stack.Screen options={{ title: 'Crear publicación', headerShown: true }} />
        <Text style={styles.emptyTitle}>Primero necesitás un comercio</Text>
        <Text style={styles.emptyText}>
          Creá tu perfil comercial para empezar a publicar en Mercado.
        </Text>
        <TouchableOpacity
          style={styles.primaryButton}
          onPress={() => router.push('/business/create')}
        >
          <Text style={styles.primaryButtonText}>Crear comercio</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Stack.Screen options={{ title: 'Nueva publicación', headerShown: true }} />

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Crear publicación</Text>
        <Text style={styles.subtitle}>
          Publicá un producto, una promoción o una novedad de tu comercio.
        </Text>

        <Text style={styles.label}>Comercio</Text>
        {businesses.map((business) => (
          <TouchableOpacity
            key={business.id}
            style={[
              styles.businessOption,
              selectedBusiness === business.id && styles.selectedOption,
            ]}
            onPress={() => setSelectedBusiness(business.id)}
          >
            <Text
              style={[
                styles.businessOptionText,
                selectedBusiness === business.id && styles.selectedOptionText,
              ]}
            >
              {business.name}
            </Text>
          </TouchableOpacity>
        ))}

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
              style={[styles.typeButton, postType === value && styles.typeSelected]}
            >
              <Text style={[styles.typeText, postType === value && styles.typeSelectedText]}>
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
              Podés seleccionar varios archivos y mezclarlos.
            </Text>
          </View>

          <TouchableOpacity style={styles.addMediaButton} onPress={pickMedia}>
            <Text style={styles.addMediaText}>+ Agregar</Text>
          </TouchableOpacity>
        </View>

        {assets.map((asset, index) => {
          const isVideo =
            asset.type === 'video' || asset.mimeType?.startsWith('video/');

          return (
            <View key={`${asset.uri}-${index}`} style={styles.mediaItem}>
              {isVideo ? (
                <SelectedVideo uri={asset.uri} />
              ) : (
                <Image source={{ uri: asset.uri }} style={styles.previewMedia} />
              )}

              <View style={styles.mediaControls}>
                <Text style={styles.mediaLabel}>
                  {isVideo ? 'Video' : 'Imagen'} {index + 1}
                </Text>

                <View style={styles.mediaButtons}>
                  <TouchableOpacity
                    style={styles.smallButton}
                    onPress={() => moveAsset(index, -1)}
                    disabled={index === 0}
                  >
                    <Text style={styles.smallButtonText}>↑</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.smallButton}
                    onPress={() => moveAsset(index, 1)}
                    disabled={index === assets.length - 1}
                  >
                    <Text style={styles.smallButtonText}>↓</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.removeButton}
                    onPress={() => removeAsset(index)}
                  >
                    <Text style={styles.removeButtonText}>Quitar</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          );
        })}

        <TouchableOpacity
          style={[styles.primaryButton, saving && styles.disabled]}
          onPress={handlePublish}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.primaryButtonText}>Publicar</Text>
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
  subtitle: { color: C.textSecondary, lineHeight: 21, marginTop: 7, marginBottom: 24 },
  label: { color: C.text, fontWeight: '700', fontSize: 14, marginBottom: 8, marginTop: 15 },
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
  businessOption: {
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: Radius.medium,
    padding: 13,
    marginBottom: 8,
    backgroundColor: C.backgroundElement,
  },
  selectedOption: { borderColor: C.primary, backgroundColor: C.backgroundSelected },
  businessOptionText: { color: C.text, fontWeight: '600' },
  selectedOptionText: { color: C.primary },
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
  typeSelected: { backgroundColor: C.backgroundSelected, borderColor: C.primary },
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
  previewMedia: { width: '100%', height: 210, backgroundColor: '#111827' },
  mediaControls: {
    padding: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  mediaLabel: { color: C.text, fontWeight: '700', fontSize: 12 },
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
  removeButton: {
    backgroundColor: '#FCEAEA',
    paddingHorizontal: 10,
    justifyContent: 'center',
    borderRadius: 7,
  },
  removeButtonText: { color: C.danger, fontWeight: '700', fontSize: 12 },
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
  emptyTitle: { color: C.text, fontSize: 20, fontWeight: '800', textAlign: 'center' },
  emptyText: { color: C.textSecondary, textAlign: 'center', lineHeight: 21, marginTop: 10 },
});