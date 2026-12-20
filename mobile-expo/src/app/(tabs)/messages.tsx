
import { useCallback, useRef, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import FormoLogo from '@/components/formo-logo';
import { Brand, Colors, Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/contexts/auth-context';
import {
  Conversation,
  getConversations,
  subscribeToConversations,
} from '@/data/conversations';

const COLORS = Colors.light;

export default function MessagesScreen() {
  const { isGuest, isAuthenticated, loading: authLoading } = useAuth();

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const requestRef = useRef(0);

  const loadConversations = useCallback(async () => {
    const requestId = ++requestRef.current;

    try {
      setError('');

      const data = await getConversations();

      if (requestId !== requestRef.current) return;

      setConversations(data);
    } catch (err) {
      if (requestId !== requestRef.current) return;

      console.error('Error cargando conversaciones:', err);

      setConversations([]);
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

  const renderConversation = ({ item }: { item: Conversation }) => (
    <Pressable
      style={({ pressed }) => [
        styles.conversationCard,
        pressed && styles.cardPressed,
      ]}
      onPress={() => openConversation(item.id)}
      accessibilityRole="button"
      accessibilityLabel={`Abrir conversación con ${item.providerName}`}
    >
      <View style={styles.avatar}>
        <Ionicons
          name="briefcase-outline"
          size={25}
          color={COLORS.primary}
        />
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

      <View style={styles.conversationAction}>
        <Ionicons
          name="chevron-forward"
          size={19}
          color={COLORS.textSecondary}
        />
      </View>
    </Pressable>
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

          <Text style={styles.emptyTitle}>
            Necesitás una cuenta
          </Text>

          <Text style={styles.emptyDescription}>
            Creá una cuenta o iniciá sesión para contactar profesionales
            y administrar tus conversaciones.
          </Text>

          <Pressable
            style={styles.exploreButton}
            onPress={() => router.push('/register')}
          >
            <Text style={styles.exploreButtonText}>
              Crear cuenta
            </Text>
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

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>
            Cargando conversaciones...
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
            onPress={() => {
              setLoading(true);
              void loadConversations();
            }}
          >
            <Ionicons name="refresh" size={18} color={Brand.white} />
            <Text style={styles.exploreButtonText}>Reintentar</Text>
          </Pressable>
        </View>
      ) : conversations.length === 0 ? (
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
                name="paper-plane"
                size={17}
                color={Brand.white}
              />
            </View>
          </View>

          <Text style={styles.emptyTitle}>
            Todavía no tenés conversaciones
          </Text>

          <Text style={styles.emptyDescription}>
            Cuando contactes a un profesional, tus conversaciones aparecerán
            acá. Encontrá un servicio y empezá a conectar.
          </Text>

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
        </View>
      ) : (
        <FlatList
          data={conversations}
          keyExtractor={(item) => item.id}
          renderItem={renderConversation}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshing={loading}
          onRefresh={() => {
            setLoading(true);
            void loadConversations();
          }}
          ListHeaderComponent={
            <View style={styles.listHeader}>
              <Text style={styles.listTitle}>Tus conversaciones</Text>
              <Text style={styles.count}>
                {conversations.length}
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
    paddingBottom: 23,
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
    padding: 14,
    borderRadius: Radius.large,
    marginBottom: 11,
    borderWidth: 1,
    borderColor: COLORS.border,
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
  conversationAction: {
    width: 28,
    height: 36,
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
