
import { useCallback, useRef, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import FormoLogo from '@/components/formo-logo';
import { Brand, Colors, Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/contexts/auth-context';
import {
  Conversation,
  deleteConversation,
  getConversations,
  setConversationArchived,
  subscribeToConversations,
} from '@/data/conversations';

const COLORS = Colors.light;

export default function MessagesScreen() {
  const { isGuest, isAuthenticated, loading: authLoading } = useAuth();

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [archivedConversations, setArchivedConversations] = useState<
    Conversation[]
  >([]);
  const [showArchived, setShowArchived] = useState(false);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState('');

  const requestRef = useRef(0);

  const loadConversations = useCallback(async () => {
    const requestId = ++requestRef.current;

    try {
      setError('');

      const [activeData, archivedData] = await Promise.all([
        getConversations(false),
        getConversations(true),
      ]);

      if (requestId !== requestRef.current) return;

      setConversations(activeData);
      setArchivedConversations(archivedData);
    } catch (err) {
      if (requestId !== requestRef.current) return;

      console.error('Error cargando conversaciones:', err);

      setConversations([]);
      setArchivedConversations([]);
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudieron cargar las conversaciones.',
      );
    } finally {
      if (requestId === requestRef.current) {
        setLoading(false);
      }
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (authLoading) return;

      if (!isAuthenticated || isGuest) {
        requestRef.current += 1;
        setConversations([]);
        setArchivedConversations([]);
        setError('');
        setLoading(false);
        return;
      }

      let active = true;

      setLoading(true);
      void loadConversations();

      const unsubscribe = subscribeToConversations(() => {
        if (active) {
          void loadConversations();
        }
      });

      return () => {
        active = false;
        requestRef.current += 1;
        unsubscribe();
      };
    }, [authLoading, isAuthenticated, isGuest, loadConversations]),
  );

  const openConversation = (id: string) => {
    router.push({
      pathname: '/chat/[id]',
      params: { id },
    });
  };

  const refresh = () => {
    setLoading(true);
    void loadConversations();
  };

  const handleArchive = (conversation: Conversation) => {
    const restoring = conversation.archived;

    Alert.alert(
      restoring ? 'Restaurar conversación' : 'Archivar conversación',
      restoring
        ? 'La conversación volverá a tu bandeja principal.'
        : 'La conversación se moverá a la sección de archivadas.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: restoring ? 'Restaurar' : 'Archivar',
          onPress: async () => {
            try {
              setActionLoading(true);

              await setConversationArchived(
                conversation.id,
                !restoring,
              );

              await loadConversations();
            } catch (err) {
              Alert.alert(
                'No se pudo completar la acción',
                err instanceof Error
                  ? err.message
                  : 'Ocurrió un error al actualizar la conversación.',
              );
            } finally {
              setActionLoading(false);
            }
          },
        },
      ],
    );
  };

  const handleDelete = (conversation: Conversation) => {
    Alert.alert(
      'Eliminar conversación',
      'Desaparecerá de tu bandeja. Los mensajes y la conversación del otro participante se conservarán.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              setActionLoading(true);

              await deleteConversation(conversation.id);
              await loadConversations();
            } catch (err) {
              Alert.alert(
                'No se pudo eliminar',
                err instanceof Error
                  ? err.message
                  : 'Ocurrió un error al eliminar la conversación.',
              );
            } finally {
              setActionLoading(false);
            }
          },
        },
      ],
    );
  };

  const renderConversation = ({ item }: { item: Conversation }) => (
    <View style={styles.conversationCard}>
      <Pressable
        style={({ pressed }) => [
          styles.conversationMain,
          pressed && styles.cardPressed,
        ]}
        onPress={() => openConversation(item.id)}
        accessibilityRole="button"
        accessibilityLabel={`Abrir conversación con ${item.providerName}`}
      >
        <View style={styles.avatar}>
          {item.providerAvatarUrl ? (
            <Image
              source={{ uri: item.providerAvatarUrl }}
              style={styles.avatarImage}
              contentFit="cover"
              transition={200}
              cachePolicy="memory-disk"
            />
          ) : (
            <Ionicons
              name="briefcase-outline"
              size={25}
              color={COLORS.primary}
            />
          )}

          <View style={styles.avatarStatus} />
        </View>

        <View style={styles.conversationInfo}>
          <Text style={styles.providerName} numberOfLines={1}>
            {item.providerName}
          </Text>

          <Text style={styles.profession} numberOfLines={1}>
            {item.profession}
          </Text>

          <Text style={styles.lastMessage} numberOfLines={1}>
            {item.lastMessage || 'Iniciá la conversación'}
          </Text>
        </View>

        <Ionicons
          name="chevron-forward"
          size={19}
          color={COLORS.textSecondary}
        />
      </Pressable>

      <View style={styles.actions}>
        <Pressable
          style={styles.conversationAction}
          onPress={() => handleArchive(item)}
          disabled={actionLoading}
          accessibilityRole="button"
          accessibilityLabel={
            item.archived
              ? 'Restaurar conversación'
              : 'Archivar conversación'
          }
          hitSlop={8}
        >
          <Ionicons
            name={item.archived ? 'arrow-undo-outline' : 'archive-outline'}
            size={19}
            color={COLORS.primary}
          />
        </Pressable>

        <Pressable
          style={styles.deleteAction}
          onPress={() => handleDelete(item)}
          disabled={actionLoading}
          accessibilityRole="button"
          accessibilityLabel="Eliminar conversación"
          hitSlop={8}
        >
          <Ionicons
            name="trash-outline"
            size={19}
            color={COLORS.danger}
          />
        </Pressable>
      </View>
    </View>
  );

  if (authLoading) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Cargando...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!isAuthenticated || isGuest) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <FormoLogo size={36} />
            <View style={styles.headerIcon}>
              <Ionicons
                name="chatbubbles-outline"
                size={20}
                color={COLORS.primary}
              />
            </View>
          </View>

          <Text style={styles.eyebrow}>CONECTÁ CON PERSONAS</Text>
          <Text style={styles.title}>Mensajes</Text>
          <Text style={styles.subtitle}>
            Todas tus conversaciones, en un solo lugar.
          </Text>
        </View>

        <View style={styles.emptyContainer}>
          <View style={styles.emptyIllustration}>
            <View style={styles.emptyBubble}>
              <Ionicons
                name="chatbubble-ellipses-outline"
                size={39}
                color={COLORS.primary}
              />
            </View>
            <View style={styles.emptyAccent}>
              <Ionicons
                name="lock-closed"
                size={17}
                color={Brand.white}
              />
            </View>
          </View>

          <Text style={styles.emptyTitle}>Necesitás una cuenta</Text>

          <Text style={styles.emptyDescription}>
            Creá una cuenta o iniciá sesión para contactar profesionales
            y administrar tus conversaciones.
          </Text>

          <Pressable
            style={styles.exploreButton}
            onPress={() => router.push('/register')}
          >
            <Text style={styles.exploreButtonText}>Crear cuenta</Text>
          </Pressable>

          <Pressable
            style={styles.loginButton}
            onPress={() => router.push('/login')}
          >
            <Text style={styles.loginButtonText}>
              Ya tengo una cuenta
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const visibleConversations = showArchived
    ? archivedConversations
    : conversations;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <FormoLogo size={36} />
          <View style={styles.headerIcon}>
            <Ionicons
              name="chatbubbles-outline"
              size={20}
              color={COLORS.primary}
            />
          </View>
        </View>

        <Text style={styles.eyebrow}>CONECTÁ CON PERSONAS</Text>
        <Text style={styles.title}>Mensajes</Text>
        <Text style={styles.subtitle}>
          Todas tus conversaciones, en un solo lugar.
        </Text>
      </View>

      <View style={styles.tabs}>
        <Pressable
          style={[styles.tab, !showArchived && styles.activeTab]}
          onPress={() => setShowArchived(false)}
        >
          <Ionicons
            name="chatbubbles-outline"
            size={17}
            color={!showArchived ? COLORS.primary : COLORS.textSecondary}
          />
          <Text style={[styles.tabText, !showArchived && styles.activeTabText]}>
            Activas
          </Text>
          <Text style={[styles.tabCount, !showArchived && styles.activeTabText]}>
            {conversations.length}
          </Text>
        </Pressable>

        <Pressable
          style={[styles.tab, showArchived && styles.activeTab]}
          onPress={() => setShowArchived(true)}
        >
          <Ionicons
            name="archive-outline"
            size={17}
            color={showArchived ? COLORS.primary : COLORS.textSecondary}
          />
          <Text style={[styles.tabText, showArchived && styles.activeTabText]}>
            Archivadas
          </Text>
          <Text style={[styles.tabCount, showArchived && styles.activeTabText]}>
            {archivedConversations.length}
          </Text>
        </Pressable>
      </View>

      {loading || actionLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>
            {actionLoading
              ? 'Actualizando conversación...'
              : 'Cargando conversaciones...'}
          </Text>
        </View>
      ) : error ? (
        <View style={styles.emptyContainer}>
          <Ionicons
            name="alert-circle-outline"
            size={48}
            color={COLORS.primary}
          />
          <Text style={styles.emptyTitle}>
            No pudimos cargar tus mensajes
          </Text>
          <Text style={styles.emptyDescription}>{error}</Text>

          <Pressable
            style={styles.exploreButton}
            onPress={refresh}
          >
            <Ionicons name="refresh" size={18} color={Brand.white} />
            <Text style={styles.exploreButtonText}>Reintentar</Text>
          </Pressable>
        </View>
      ) : visibleConversations.length === 0 ? (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIllustration}>
            <View style={styles.emptyBubble}>
              <Ionicons
                name={
                  showArchived
                    ? 'archive-outline'
                    : 'chatbubble-ellipses-outline'
                }
                size={39}
                color={COLORS.primary}
              />
            </View>
            <View style={styles.emptyAccent}>
              <Ionicons
                name={showArchived ? 'checkmark' : 'paper-plane'}
                size={17}
                color={Brand.white}
              />
            </View>
          </View>

          <Text style={styles.emptyTitle}>
            {showArchived
              ? 'No tenés conversaciones archivadas'
              : 'Todavía no tenés conversaciones'}
          </Text>

          <Text style={styles.emptyDescription}>
            {showArchived
              ? 'Cuando archives una conversación, aparecerá en esta sección. Podrás restaurarla cuando quieras.'
              : 'Cuando contactes a un profesional, tus conversaciones aparecerán acá. Encontrá un servicio y empezá a conectar.'}
          </Text>

          {!showArchived && (
            <Pressable
              style={styles.exploreButton}
              onPress={() => router.push('/explore')}
            >
              <Ionicons
                name="search-outline"
                size={18}
                color={Brand.white}
              />
              <Text style={styles.exploreButtonText}>
                Explorar servicios
              </Text>
            </Pressable>
          )}
        </View>
      ) : (
        <FlatList
          data={visibleConversations}
          keyExtractor={(item) => item.id}
          renderItem={renderConversation}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshing={loading}
          onRefresh={refresh}
          ListHeaderComponent={
            <View style={styles.listHeader}>
              <Text style={styles.listTitle}>
                {showArchived
                  ? 'Conversaciones archivadas'
                  : 'Tus conversaciones'}
              </Text>
              <Text style={styles.count}>
                {visibleConversations.length}
              </Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
    paddingBottom: 20,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 29,
  },
  headerIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: COLORS.backgroundSelected,
    justifyContent: 'center',
    alignItems: 'center',
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.4,
    color: Brand.turquoise,
    marginBottom: 7,
  },
  title: {
    fontSize: 29,
    fontWeight: '900',
    color: COLORS.text,
    letterSpacing: -0.6,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 7,
    lineHeight: 19,
  },
  tabs: {
    flexDirection: 'row',
    marginHorizontal: Spacing.three,
    marginBottom: 17,
    padding: 4,
    borderRadius: Radius.medium,
    backgroundColor: COLORS.backgroundSelected,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 11,
    borderRadius: Radius.medium,
  },
  activeTab: {
    backgroundColor: Brand.white,
  },
  tabText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '800',
  },
  activeTabText: {
    color: COLORS.primary,
  },
  tabCount: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '900',
  },
  list: {
    paddingHorizontal: Spacing.three,
    paddingBottom: 35,
  },
  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
    gap: 9,
  },
  listTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: COLORS.text,
  },
  count: {
    minWidth: 23,
    height: 23,
    borderRadius: 12,
    backgroundColor: COLORS.backgroundSelected,
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '900',
    textAlign: 'center',
    textAlignVertical: 'center',
    overflow: 'hidden',
  },
  conversationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Brand.white,
    padding: 12,
    borderRadius: Radius.large,
    marginBottom: 11,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  conversationMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: 0,
  },
  cardPressed: {
    opacity: 0.75,
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 18,
    backgroundColor: COLORS.backgroundSelected,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
    borderRadius: 18,
  },
  avatarStatus: {
    position: 'absolute',
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: Brand.turquoise,
    borderWidth: 2,
    borderColor: Brand.white,
    right: 1,
    bottom: 1,
  },
  conversationInfo: {
    flex: 1,
    minWidth: 0,
    marginLeft: 13,
    marginRight: 8,
  },
  providerName: {
    fontSize: 14,
    fontWeight: '900',
    color: COLORS.text,
  },
  profession: {
    fontSize: 11,
    color: COLORS.primary,
    fontWeight: '700',
    marginTop: 3,
  },
  lastMessage: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 7,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 5,
    borderLeftWidth: 1,
    borderLeftColor: COLORS.border,
    paddingLeft: 5,
  },
  conversationAction: {
    width: 34,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteAction: {
    width: 34,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
    padding: 25,
  },
  loadingText: {
    color: COLORS.textSecondary,
    fontSize: 12,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 34,
    paddingBottom: 45,
  },
  emptyIllustration: {
    width: 112,
    height: 112,
    borderRadius: 35,
    backgroundColor: COLORS.backgroundSelected,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 25,
    position: 'relative',
  },
  emptyBubble: {
    width: 75,
    height: 75,
    borderRadius: 25,
    backgroundColor: Brand.white,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyAccent: {
    position: 'absolute',
    right: 4,
    bottom: 4,
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: Brand.turquoise,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: COLORS.background,
  },
  emptyTitle: {
    fontSize: 19,
    fontWeight: '900',
    color: COLORS.text,
    textAlign: 'center',
  },
  emptyDescription: {
    fontSize: 13,
    lineHeight: 21,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 11,
  },
  exploreButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 22,
    paddingVertical: 15,
    borderRadius: Radius.medium,
    marginTop: 25,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },
  exploreButtonText: {
    color: Brand.white,
    fontSize: 13,
    fontWeight: '900',
  },
  loginButton: {
    marginTop: 12,
    padding: 12,
  },
  loginButtonText: {
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: '800',
  },
});
