
import { useCallback, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Brand, Colors, Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/contexts/auth-context';
import { supabase } from '@/lib/supabase';

const COLORS = Colors.light;
const PAGE_SIZE = 20;

type AdminUser = {
  user_id: string;
  full_name: string;
  account_type: string;
  created_at: string;
};

export default function AdminUsersScreen() {
  const { user, isAuthenticated, loading: authLoading } = useAuth();

  const [users, setUsers] = useState<AdminUser[]>([]);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [authorized, setAuthorized] = useState(false);

  const loadUsers = useCallback(
    async (searchValue: string, start: number, append: boolean) => {
      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }

      setError(null);

      try {
        const { data, error: rpcError } = await supabase.rpc(
          'admin_list_users',
          {
            p_search: searchValue || null,
            p_limit: PAGE_SIZE,
            p_offset: start,
          },
        );

        if (rpcError) throw rpcError;

        const result = (data ?? []) as AdminUser[];

        setUsers((previous) =>
          append ? [...previous, ...result] : result,
        );

        setOffset(start + result.length);
        setHasMore(result.length === PAGE_SIZE);
      } catch (err) {
        console.error('Error cargando usuarios:', err);
        setError(
          err instanceof Error
            ? err.message
            : 'No se pudieron cargar los usuarios.',
        );
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [],
  );

  const verifyAndLoad = useCallback(async () => {
    if (authLoading) return;

    if (!isAuthenticated || !user || user.is_anonymous) {
      setAuthorized(false);
      setLoading(false);
      router.replace('/login' as never);
      return;
    }

    setLoading(true);

    try {
      const { data, error: accessError } = await supabase.rpc(
        'is_current_user_admin',
      );

      if (accessError) throw accessError;

      if (data !== true) {
        setAuthorized(false);
        setLoading(false);
        router.replace('/(tabs)/profile' as never);
        return;
      }

      setAuthorized(true);
      await loadUsers(search, 0, false);
    } catch (err) {
      console.error('Error verificando acceso administrativo:', err);
      setAuthorized(false);
      setLoading(false);
      setError('No se pudo verificar el acceso administrativo.');
    }
  }, [authLoading, isAuthenticated, user?.id, search, loadUsers]);

  useFocusEffect(
    useCallback(() => {
      void verifyAndLoad();
    }, [verifyAndLoad]),
  );

  const handleSearch = () => {
    setSearch(searchInput.trim());
  };

  const handleLoadMore = () => {
    if (!hasMore || loadingMore || loading) return;
    void loadUsers(search, offset, true);
  };

  const formatDate = (value: string) => {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return 'Fecha no disponible';
    }

    return date.toLocaleDateString('es-AR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  const accountLabel = (type: string) => {
    if (type === 'provider') return 'Proveedor';
    if (type === 'customer') return 'Cliente';
    return 'Sin clasificar';
  };

  if (authLoading || (loading && !error && !authorized)) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>
          Verificando acceso administrativo...
        </Text>
      </SafeAreaView>
    );
  }

  if (!authorized) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <Ionicons
          name="lock-closed-outline"
          size={34}
          color={COLORS.danger}
        />
        <Text style={styles.errorTitle}>Acceso no autorizado</Text>
        <Pressable
          style={styles.primaryButton}
          onPress={() => router.replace('/admin' as never)}
        >
          <Text style={styles.primaryButtonText}>
            Volver al panel
          </Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <FlatList
        data={users}
        keyExtractor={(item) => item.user_id}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View>
            <View style={styles.header}>
              <Pressable
                style={styles.backIcon}
                onPress={() => router.replace('/admin' as never)}
              >
                <Ionicons
                  name="arrow-back"
                  size={21}
                  color={COLORS.text}
                />
              </Pressable>

              <View style={styles.headerText}>
                <Text style={styles.eyebrow}>
                  FORMO · CONTROL INTERNO
                </Text>
                <Text style={styles.title}>Usuarios</Text>
              </View>
            </View>

            <View style={styles.infoCard}>
              <Ionicons
                name="shield-checkmark-outline"
                size={22}
                color={COLORS.success}
              />
              <Text style={styles.infoText}>
                Consulta administrativa de perfiles. Esta pantalla
                no modifica cuentas ni permisos.
              </Text>
            </View>

            <Text style={styles.sectionTitle}>
              Directorio de usuarios
            </Text>

            <View style={styles.searchContainer}>
              <Ionicons
                name="search-outline"
                size={20}
                color={COLORS.textSecondary}
              />

              <TextInput
                style={styles.searchInput}
                value={searchInput}
                onChangeText={setSearchInput}
                placeholder="Buscar por nombre o apellido"
                placeholderTextColor={COLORS.textSecondary}
                returnKeyType="search"
                onSubmitEditing={handleSearch}
                autoCapitalize="none"
              />

              {searchInput.length > 0 && (
                <Pressable
                  onPress={() => {
                    setSearchInput('');
                    setSearch('');
                  }}
                >
                  <Ionicons
                    name="close-circle"
                    size={19}
                    color={COLORS.textSecondary}
                  />
                </Pressable>
              )}

              <Pressable
                style={styles.searchButton}
                onPress={handleSearch}
              >
                <Text style={styles.searchButtonText}>Buscar</Text>
              </Pressable>
            </View>

            <Text style={styles.resultText}>
              {users.length > 0
                ? `${users.length} usuarios cargados`
                : 'Directorio de usuarios'}
            </Text>

            {error && (
              <View style={styles.errorCard}>
                <Ionicons
                  name="alert-circle-outline"
                  size={21}
                  color={COLORS.danger}
                />
                <Text style={styles.errorDescription}>{error}</Text>
                <Pressable
                  onPress={() => void loadUsers(search, 0, false)}
                >
                  <Text style={styles.retryText}>Reintentar</Text>
                </Pressable>
              </View>
            )}

            {loading && (
              <ActivityIndicator
                size="small"
                color={COLORS.primary}
                style={styles.inlineLoader}
              />
            )}
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.userCard}>
            <View style={styles.avatar}>
              <Ionicons
                name="person-outline"
                size={23}
                color={COLORS.primary}
              />
            </View>

            <View style={styles.userInfo}>
              <Text style={styles.userName}>
                {item.full_name || 'Usuario sin nombre'}
              </Text>

              <Text style={styles.userId} numberOfLines={1}>
                ID: {item.user_id}
              </Text>

              <View style={styles.userMeta}>
                <View
                  style={[
                    styles.accountBadge,
                    item.account_type === 'provider'
                      ? styles.providerBadge
                      : styles.customerBadge,
                  ]}
                >
                  <Text style={styles.accountBadgeText}>
                    {accountLabel(item.account_type)}
                  </Text>
                </View>

                <Text style={styles.dateText}>
                  Registro: {formatDate(item.created_at)}
                </Text>
              </View>
            </View>
          </View>
        )}
        ListEmptyComponent={
          !loading ? (
            <View style={styles.emptyState}>
              <Ionicons
                name="people-outline"
                size={34}
                color={COLORS.textSecondary}
              />
              <Text style={styles.emptyTitle}>
                No se encontraron usuarios
              </Text>
              <Text style={styles.emptyDescription}>
                Probá con otro nombre o apellido.
              </Text>
            </View>
          ) : undefined
        }
        ListFooterComponent={
          hasMore ? (
            <Pressable
              style={styles.loadMoreButton}
              onPress={handleLoadMore}
              disabled={loadingMore}
            >
              {loadingMore ? (
                <ActivityIndicator color={COLORS.primary} />
              ) : (
                <Text style={styles.loadMoreText}>
                  Cargar más usuarios
                </Text>
              )}
            </Pressable>
          ) : users.length > 0 ? (
            <Text style={styles.endText}>
              No hay más usuarios para mostrar.
            </Text>
          ) : undefined
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    padding: Spacing.four,
    paddingBottom: 40,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
  },
  loadingText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    marginTop: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 23,
  },
  backIcon: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: Brand.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
  },
  eyebrow: {
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1,
    color: COLORS.primary,
  },
  title: {
    fontSize: 24,
    fontWeight: '900',
    color: COLORS.text,
    marginTop: 3,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 15,
    borderRadius: Radius.large,
    backgroundColor: '#EAF8F1',
    marginBottom: 26,
  },
  infoText: {
    flex: 1,
    color: COLORS.text,
    fontSize: 11,
    lineHeight: 17,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: COLORS.text,
    marginBottom: 13,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    minHeight: 52,
    paddingHorizontal: 13,
    backgroundColor: Brand.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: Radius.medium,
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    color: COLORS.text,
    fontSize: 12,
    paddingVertical: 12,
  },
  searchButton: {
    backgroundColor: COLORS.primary,
    borderRadius: Radius.small,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  searchButtonText: {
    color: Brand.white,
    fontSize: 11,
    fontWeight: '800',
  },
  resultText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginTop: 14,
    marginBottom: 10,
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 13,
    padding: 15,
    backgroundColor: Brand.white,
    borderRadius: Radius.large,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 10,
  },
  avatar: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: COLORS.backgroundSelected,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userInfo: {
    flex: 1,
    minWidth: 0,
  },
  userName: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '900',
  },
  userId: {
    color: COLORS.textSecondary,
    fontSize: 9,
    marginTop: 4,
  },
  userMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 9,
  },
  accountBadge: {
    borderRadius: Radius.full,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  providerBadge: {
    backgroundColor: '#E9F0FF',
  },
  customerBadge: {
    backgroundColor: '#EAF8F1',
  },
  accountBadgeText: {
    color: COLORS.text,
    fontSize: 9,
    fontWeight: '800',
  },
  dateText: {
    color: COLORS.textSecondary,
    fontSize: 10,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 38,
    paddingHorizontal: 20,
  },
  emptyTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '900',
    marginTop: 12,
  },
  emptyDescription: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginTop: 5,
    textAlign: 'center',
  },
  errorCard: {
    padding: 14,
    backgroundColor: '#FCECEC',
    borderRadius: Radius.medium,
    gap: 8,
    marginBottom: 12,
  },
  errorDescription: {
    color: COLORS.text,
    fontSize: 11,
    lineHeight: 17,
  },
  retryText: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '900',
  },
  inlineLoader: {
    marginVertical: 20,
  },
  loadMoreButton: {
    minHeight: 46,
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: Radius.medium,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  loadMoreText: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '900',
  },
  endText: {
    color: COLORS.textSecondary,
    fontSize: 10,
    textAlign: 'center',
    marginTop: 18,
  },
  primaryButton: {
    minHeight: 46,
    backgroundColor: COLORS.primary,
    borderRadius: Radius.medium,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 22,
    marginTop: 18,
  },
  primaryButtonText: {
    color: Brand.white,
    fontSize: 12,
    fontWeight: '900',
  },
  errorTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '900',
    marginTop: 12,
  },
});
