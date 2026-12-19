import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';

import { Colors, Radius, Spacing } from '@/constants/theme';
import {
  getBusiness,
  getMyMarketPosts,
  setMarketPostStatus,
  deleteMarketPost,
  type Business,
  type MarketPost,
} from '@/data/market-store';

const C = Colors.light;

export default function BusinessPostsScreen() {
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const businessId = Array.isArray(params.id) ? params.id[0] : params.id;

  const [business, setBusiness] = useState<Business | null>(null);
  const [posts, setPosts] = useState<MarketPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [processingIds, setProcessingIds] = useState<string[]>([]);

  const load = useCallback(async () => {
    if (!businessId) {
      setError('No se recibió el identificador del comercio.');
      setLoading(false);
      setRefreshing(false);
      return;
    }

    try {
      setError(null);

      const [businessData, postData] = await Promise.all([
        getBusiness(businessId),
        getMyMarketPosts(businessId),
      ]);

      setBusiness(businessData);
      setPosts(postData);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : 'No se pudieron cargar las publicaciones.',
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [businessId]);

  useEffect(() => {
    load();
  }, [load]);

  async function changeStatus(post: MarketPost) {
    if (processingIds.includes(post.id)) return;

    const nextStatus =
      post.status === 'published' ? 'archived' : 'published';

    setProcessingIds((current) => [...current, post.id]);

    try {
      await setMarketPostStatus(post.id, nextStatus);

      setPosts((current) =>
        current.map((item) =>
          item.id === post.id
            ? { ...item, status: nextStatus }
            : item,
        ),
      );
    } catch (statusError) {
      Alert.alert(
        'Error',
        statusError instanceof Error
          ? statusError.message
          : 'No se pudo cambiar el estado de la publicación.',
      );
    } finally {
      setProcessingIds((current) =>
        current.filter((id) => id !== post.id),
      );
    }
  }

  function confirmDelete(post: MarketPost) {
    Alert.alert(
      'Eliminar publicación',
      `¿Querés eliminar "${post.title}"? Esta acción no se puede deshacer.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            if (processingIds.includes(post.id)) return;

            setProcessingIds((current) => [...current, post.id]);

            try {
              await deleteMarketPost(post.id);

              setPosts((current) =>
                current.filter((item) => item.id !== post.id),
              );
            } catch (deleteError) {
              Alert.alert(
                'Error',
                deleteError instanceof Error
                  ? deleteError.message
                  : 'No se pudo eliminar la publicación.',
              );
            } finally {
              setProcessingIds((current) =>
                current.filter((id) => id !== post.id),
              );
            }
          },
        },
      ],
    );
  }

  function renderPost({ item }: { item: MarketPost }) {
    const statusLabel =
      item.status === 'published'
        ? 'Publicada'
        : item.status === 'draft'
          ? 'Borrador'
          : 'Archivada';

    const isProcessing = processingIds.includes(item.id);

    return (
      <View style={styles.card}>
        <View style={styles.cardTop}>
          <View style={styles.cardInfo}>
            <Text style={styles.postTitle}>{item.title}</Text>
            <Text style={styles.meta}>
              {item.post_type === 'product'
                ? 'Producto'
                : item.post_type === 'promotion'
                  ? 'Promoción'
                  : 'Novedad'}{' '}
              · {statusLabel}
            </Text>
          </View>

          {item.post_type === 'product' && item.price !== null && (
            <Text style={styles.price}>
              ${item.price.toLocaleString('es-AR')}
            </Text>
          )}
        </View>

        {item.description ? (
          <Text style={styles.description} numberOfLines={2}>
            {item.description}
          </Text>
        ) : null}

        <Text style={styles.mediaCount}>
          {item.media?.length ?? 0}{' '}
          {(item.media?.length ?? 0) === 1
            ? 'archivo multimedia'
            : 'archivos multimedia'}
        </Text>

        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={() => router.push(`/market/${item.id}`)}
            disabled={isProcessing}
          >
            <Text style={styles.secondaryText}>Ver</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.editButton}
            onPress={() =>
              router.push({
                pathname: '/market/edit/[id]',
                params: { id: item.id },
              })
            }
            disabled={isProcessing}
          >
            <Text style={styles.editText}>Editar</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.actions}>
          <TouchableOpacity
            style={[
              styles.secondaryButton,
              isProcessing && styles.disabledButton,
            ]}
            onPress={() => changeStatus(item)}
            disabled={isProcessing}
          >
            {isProcessing ? (
              <ActivityIndicator size="small" color={C.primary} />
            ) : (
              <Text style={styles.secondaryText}>
                {item.status === 'published' ? 'Archivar' : 'Publicar'}
              </Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.deleteButton,
              isProcessing && styles.disabledButton,
            ]}
            onPress={() => confirmDelete(item)}
            disabled={isProcessing}
          >
            <Text style={styles.deleteText}>Eliminar</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <Stack.Screen options={{ title: 'Publicaciones' }} />
        <ActivityIndicator size="large" color={C.primary} />
      </View>
    );
  }

  if (error && !business) {
    return (
      <View style={styles.center}>
        <Stack.Screen options={{ title: 'Publicaciones' }} />
        <Text style={styles.errorTitle}>No se pudo cargar el comercio</Text>
        <Text style={styles.errorText}>{error}</Text>

        <TouchableOpacity style={styles.retryButton} onPress={load}>
          <Text style={styles.retryText}>Reintentar</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <Stack.Screen
        options={{
          title: business?.name ?? 'Publicaciones',
          headerShown: true,
        }}
      />

      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.title}>Publicaciones</Text>
          <Text style={styles.subtitle}>
            {business?.name ?? 'Administración del comercio'}
          </Text>
        </View>

        <TouchableOpacity
          style={styles.addButton}
          onPress={() =>
            router.push({
              pathname: '/market/create',
              params: { businessId },
            })
          }
          disabled={!businessId}
        >
          <Text style={styles.addButtonText}>+ Crear</Text>
        </TouchableOpacity>
      </View>

      {error ? (
        <View style={styles.inlineError}>
          <Text style={styles.inlineErrorText}>{error}</Text>
          <TouchableOpacity onPress={load}>
            <Text style={styles.inlineRetry}>Reintentar</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      <FlatList
        data={posts}
        keyExtractor={(item) => item.id}
        renderItem={renderPost}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              load();
            }}
            tintColor={C.primary}
          />
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>
              Todavía no hay publicaciones
            </Text>
            <Text style={styles.emptyText}>
              Creá una publicación para mostrar productos, promociones o
              novedades.
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.background },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.four,
  },
  header: {
    padding: Spacing.four,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerText: { flex: 1 },
  title: { fontSize: 23, fontWeight: '800', color: C.text },
  subtitle: { color: C.textSecondary, marginTop: 4 },
  addButton: {
    backgroundColor: C.primary,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: Radius.medium,
  },
  addButtonText: { color: '#FFFFFF', fontWeight: '700' },
  list: {
    paddingHorizontal: Spacing.four,
    paddingBottom: 40,
    flexGrow: 1,
  },
  card: {
    backgroundColor: C.backgroundElement,
    borderRadius: Radius.large,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: C.border,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  cardInfo: { flex: 1 },
  postTitle: { fontSize: 16, fontWeight: '800', color: C.text },
  meta: { color: C.textSecondary, fontSize: 12, marginTop: 5 },
  price: { color: C.primary, fontWeight: '800' },
  description: { color: C.textSecondary, marginTop: 10, lineHeight: 19 },
  mediaCount: { color: C.textSecondary, fontSize: 12, marginTop: 10 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 12 },
  secondaryButton: {
    flex: 1,
    borderRadius: Radius.small,
    backgroundColor: C.backgroundSelected,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryText: { color: C.primary, fontWeight: '700', fontSize: 12 },
  editButton: {
    flex: 1,
    borderRadius: Radius.small,
    backgroundColor: '#E8F5F3',
    paddingVertical: 10,
    alignItems: 'center',
  },
  editText: { color: '#087F78', fontWeight: '700', fontSize: 12 },
  deleteButton: {
    flex: 1,
    borderRadius: Radius.small,
    backgroundColor: '#FCEAEA',
    paddingVertical: 10,
    alignItems: 'center',
  },
  deleteText: { color: C.danger, fontWeight: '700', fontSize: 12 },
  disabledButton: { opacity: 0.55 },
  empty: { alignItems: 'center', padding: 30, marginTop: 40 },
  emptyTitle: { color: C.text, fontSize: 17, fontWeight: '800' },
  emptyText: {
    color: C.textSecondary,
    textAlign: 'center',
    lineHeight: 21,
    marginTop: 8,
  },
  errorTitle: {
    color: C.text,
    fontSize: 17,
    fontWeight: '800',
    textAlign: 'center',
  },
  errorText: {
    color: C.textSecondary,
    textAlign: 'center',
    lineHeight: 21,
    marginTop: 8,
  },
  retryButton: {
    marginTop: 18,
    backgroundColor: C.primary,
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: Radius.medium,
  },
  retryText: { color: '#FFFFFF', fontWeight: '700' },
  inlineError: {
    marginHorizontal: Spacing.four,
    marginBottom: 10,
    padding: 12,
    borderRadius: Radius.medium,
    backgroundColor: '#FCEAEA',
  },
  inlineErrorText: { color: C.danger, fontSize: 13 },
  inlineRetry: {
    color: C.primary,
    fontWeight: '700',
    marginTop: 6,
  },
});