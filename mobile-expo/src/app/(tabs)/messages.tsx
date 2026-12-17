import { useCallback, useState } from 'react';
import { useFocusEffect, router } from 'expo-router';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  Conversation,
  getConversations,
} from '@/data/conversations';

const COLORS = {
  primary: '#6654D9',
  background: '#F7F7FC',
  white: '#FFFFFF',
  text: '#202033',
  muted: '#85859A',
  border: '#ECECF3',
  accent: '#F0EDFF',
};

export default function MessagesScreen() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);

  const loadConversations = useCallback(async () => {
    try {
      const data = await getConversations();
      setConversations(data);
    } catch (error) {
      console.error('Error cargando conversaciones:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadConversations();
    }, [loadConversations]),
  );

  const renderConversation = ({ item }: { item: Conversation }) => (
    <Pressable
      style={styles.conversationCard}
      onPress={() =>
        router.push({
          pathname: '/chat/[id]',
          params: { id: item.id },
        })
      }
    >
      <View style={styles.avatar}>
        <Text style={styles.avatarEmoji}>{item.serviceEmoji}</Text>
      </View>

      <View style={styles.conversationInfo}>
        <Text style={styles.providerName}>{item.providerName}</Text>
        <Text style={styles.profession}>{item.profession}</Text>
        <Text style={styles.lastMessage} numberOfLines={1}>
          {item.lastMessage || 'Iniciá la conversación'}
        </Text>
      </View>

      <Text style={styles.arrow}>›</Text>
    </Pressable>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Mensajes</Text>
        <Text style={styles.subtitle}>
          Tus conversaciones en FORMO
        </Text>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : conversations.length === 0 ? (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIcon}>
            <Text style={styles.emptyEmoji}>💬</Text>
          </View>

          <Text style={styles.emptyTitle}>
            Todavía no tenés conversaciones
          </Text>

          <Text style={styles.emptyDescription}>
            Cuando contactes a un profesional, tus conversaciones aparecerán acá.
          </Text>

          <Pressable
            style={styles.exploreButton}
            onPress={() => router.push('/explore')}
          >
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
    paddingHorizontal: 22,
    paddingTop: 20,
    paddingBottom: 22,
  },
  title: {
    fontSize: 27,
    fontWeight: '900',
    color: COLORS.text,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.muted,
    marginTop: 6,
  },
  list: {
    paddingHorizontal: 18,
    paddingBottom: 30,
  },
  conversationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    padding: 15,
    borderRadius: 17,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 18,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarEmoji: {
    fontSize: 26,
  },
  conversationInfo: {
    flex: 1,
    marginLeft: 13,
  },
  providerName: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
  },
  profession: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 3,
  },
  lastMessage: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 7,
  },
  arrow: {
    fontSize: 25,
    color: COLORS.muted,
    marginLeft: 8,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 35,
  },
  emptyIcon: {
    width: 85,
    height: 85,
    borderRadius: 28,
    backgroundColor: COLORS.accent,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 22,
  },
  emptyEmoji: {
    fontSize: 38,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.text,
    textAlign: 'center',
  },
  emptyDescription: {
    fontSize: 13,
    lineHeight: 21,
    color: COLORS.muted,
    textAlign: 'center',
    marginTop: 10,
  },
  exploreButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 23,
    paddingVertical: 14,
    borderRadius: 13,
    marginTop: 23,
  },
  exploreButtonText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '800',
  },
});