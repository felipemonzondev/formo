import { useCallback, useRef, useState } from 'react';
import {
  router,
  useFocusEffect,
  useLocalSearchParams,
} from 'expo-router';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';

import FormoLogo from '@/components/formo-logo';
import { Brand, Colors, Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/contexts/auth-context';
import {
  Conversation,
  ConversationMessage,
  deleteConversation,
  getConversation,
  getCurrentUserId,
  sendMessage,
  setConversationArchived,
  subscribeToConversation,
} from '@/data/conversations';

const C = Colors.light;

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const conversationId = Array.isArray(id) ? id[0] : id;

  const { isGuest, isAuthenticated, loading: authLoading } = useAuth();

  const [conversation, setConversation] =
    useState<Conversation | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [messageText, setMessageText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [managingConversation, setManagingConversation] = useState(false);
  const [error, setError] = useState('');

  const requestRef = useRef(0);
  const sendingRef = useRef(false);
  const managingRef = useRef(false);

  const loadConversation = useCallback(async () => {
    const requestId = ++requestRef.current;

    if (!conversationId) {
      setConversation(null);
      setError('La conversación no es válida.');
      setLoading(false);
      return;
    }

    try {
      setError('');

      const [data, userId] = await Promise.all([
        getConversation(conversationId),
        getCurrentUserId(),
      ]);

      if (requestId !== requestRef.current) return;

      setCurrentUserId(userId);
      setConversation(data || null);

      if (!data) {
        setError('No encontramos esta conversación.');
      }
    } catch (err) {
      if (requestId !== requestRef.current) return;

      console.error('Error cargando conversación:', err);

      setConversation(null);
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo cargar la conversación.',
      );
    } finally {
      if (requestId === requestRef.current) {
        setLoading(false);
      }
    }
  }, [conversationId]);

  useFocusEffect(
    useCallback(() => {
      if (authLoading) return;

      if (!isAuthenticated || isGuest) {
        setLoading(false);
        setConversation(null);
        setError('');
        return;
      }

      let active = true;

      setLoading(true);
      void loadConversation();

      const unsubscribe = subscribeToConversation(
        conversationId || '',
        () => {
          if (active) {
            void loadConversation();
          }
        },
      );

      return () => {
        active = false;
        requestRef.current += 1;
        unsubscribe();
      };
    }, [
      authLoading,
      isAuthenticated,
      isGuest,
      conversationId,
      loadConversation,
    ]),
  );

  const handleSendMessage = async () => {
    const cleanText = messageText.trim();

    if (
      !cleanText ||
      sendingRef.current ||
      managingRef.current ||
      !conversationId ||
      !conversation
    ) {
      return;
    }

    if (cleanText.length > 2000) {
      return;
    }

    sendingRef.current = true;
    setSending(true);

    try {
      const updatedConversation = await sendMessage(
        conversationId,
        cleanText,
      );

      setConversation(updatedConversation);
      setMessageText('');
      setError('');
    } catch (err) {
      console.error('Error enviando mensaje:', err);

      setError(
        err instanceof Error
          ? err.message
          : 'Ocurrió un problema al enviar el mensaje.',
      );
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  };

  const handleArchive = () => {
    if (
      !conversation ||
      managingRef.current ||
      sendingRef.current
    ) {
      return;
    }

    const archived = conversation.archived;

    Alert.alert(
      archived ? 'Restaurar conversación' : 'Archivar conversación',
      archived
        ? 'La conversación volverá a tu bandeja principal.'
        : 'La conversación se moverá a la sección de archivadas.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: archived ? 'Restaurar' : 'Archivar',
          onPress: async () => {
            if (managingRef.current || sendingRef.current) return;

            managingRef.current = true;
            setManagingConversation(true);
            setError('');

            try {
              await setConversationArchived(conversation.id, !archived);
              router.back();
            } catch (err) {
              Alert.alert(
                'No se pudo completar la acción',
                err instanceof Error ? err.message : 'Ocurrió un error.',
              );
            } finally {
              managingRef.current = false;
              setManagingConversation(false);
            }
          },
        },
      ],
    );
  };

  const handleDelete = () => {
    if (
      !conversation ||
      managingRef.current ||
      sendingRef.current
    ) {
      return;
    }

    Alert.alert(
      'Eliminar conversación',
      'Desaparecerá de tu bandeja. Los mensajes y la conversación del otro participante se conservarán.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            if (managingRef.current || sendingRef.current) return;

            managingRef.current = true;
            setManagingConversation(true);
            setError('');

            try {
              await deleteConversation(conversation.id);
              router.back();
            } catch (err) {
              Alert.alert(
                'No se pudo eliminar',
                err instanceof Error ? err.message : 'Ocurrió un error.',
              );
            } finally {
              managingRef.current = false;
              setManagingConversation(false);
            }
          },
        },
      ],
    );
  };

  const showConversationOptions = () => {
    if (
      !conversation ||
      managingRef.current ||
      sendingRef.current
    ) {
      return;
    }

    Alert.alert(
      'Administrar conversación',
      'Elegí qué querés hacer.',
      [
        {
          text: conversation.archived ? 'Restaurar' : 'Archivar',
          onPress: handleArchive,
        },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: handleDelete,
        },
        { text: 'Cancelar', style: 'cancel' },
      ],
    );
  };

  const renderMessage = ({ item }: { item: ConversationMessage }) => {
    const isMine = item.senderId === currentUserId;
    const date = new Date(item.createdAt);

    const time = Number.isNaN(date.getTime())
      ? ''
      : date.toLocaleTimeString('es-AR', {
          hour: '2-digit',
          minute: '2-digit',
        });

    return (
      <View
        style={[
          styles.messageRow,
          isMine ? styles.myMessageRow : styles.theirMessageRow,
        ]}
      >
        {!isMine && (
          <View style={styles.messageAvatar}>
            {conversation?.providerAvatarUrl ? (
              <Image
                source={{ uri: conversation.providerAvatarUrl }}
                style={styles.messageAvatarImage}
                contentFit="cover"
                cachePolicy="memory-disk"
              />
            ) : (
              <Ionicons name="person" size={13} color={Brand.primary} />
            )}
          </View>
        )}

        <View
          style={[
            styles.messageBubble,
            isMine ? styles.myMessage : styles.theirMessage,
          ]}
        >
          <Text
            style={[
              styles.messageText,
              isMine ? styles.myMessageText : styles.theirMessageText,
            ]}
          >
            {item.text}
          </Text>

          <View style={styles.messageFooter}>
            <Text
              style={[
                styles.messageTime,
                isMine ? styles.myMessageTime : styles.theirMessageTime,
              ]}
            >
              {time}
            </Text>

            {isMine && (
              <Ionicons
                name="checkmark-done"
                size={14}
                color="#C8D9FF"
              />
            )}
          </View>
        </View>
      </View>
    );
  };

  if (authLoading || loading) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Brand.primary} />
          <Text style={styles.loadingText}>
            Cargando conversación...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!isAuthenticated || isGuest) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.center}>
          <View style={styles.errorIcon}>
            <Ionicons
              name="lock-closed-outline"
              size={34}
              color={Brand.primary}
            />
          </View>

          <Text style={styles.errorTitle}>
            Necesitás una cuenta
          </Text>

          <Text style={styles.errorDescription}>
            Iniciá sesión o creá una cuenta para acceder a tus mensajes.
          </Text>

          <Pressable
            style={styles.backButton}
            onPress={() => router.push('/login')}
          >
            <Text style={styles.backButtonText}>Iniciar sesión</Text>
          </Pressable>

          <Pressable
            style={styles.secondaryButton}
            onPress={() => router.push('/register')}
          >
            <Text style={styles.secondaryButtonText}>Crear cuenta</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  if (!conversation) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.center}>
          <View style={styles.errorIcon}>
            <Ionicons
              name="chatbubble-ellipses-outline"
              size={34}
              color={Brand.primary}
            />
          </View>

          <Text style={styles.errorTitle}>
            No pudimos abrir el chat
          </Text>

          <Text style={styles.errorDescription}>
            {error || 'No encontramos esta conversación.'}
          </Text>

          <Pressable
            style={styles.backButton}
            onPress={() => {
              setLoading(true);
              void loadConversation();
            }}
          >
            <Text style={styles.backButtonText}>Reintentar</Text>
          </Pressable>

          <Pressable
            style={styles.secondaryButton}
            onPress={() => router.back()}
          >
            <Text style={styles.secondaryButtonText}>
              Volver a mensajes
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.keyboardContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 10 : 0}
      >
        <View style={styles.header}>
          <Pressable
            style={styles.backIcon}
            onPress={() => router.back()}
            disabled={managingConversation}
            accessibilityRole="button"
            accessibilityLabel="Volver a mensajes"
          >
            <Ionicons name="arrow-back" size={21} color={C.text} />
          </Pressable>

          <View style={styles.avatar}>
            {conversation.providerAvatarUrl ? (
              <Image
                source={{ uri: conversation.providerAvatarUrl }}
                style={styles.headerAvatarImage}
                contentFit="cover"
                transition={200}
                cachePolicy="memory-disk"
              />
            ) : (
              <Text style={styles.avatarEmoji}>
                {conversation.serviceEmoji}
              </Text>
            )}
          </View>

          <View style={styles.headerInfo}>
            <Text style={styles.providerName} numberOfLines={1}>
              {conversation.providerName}
            </Text>

            <Text style={styles.profession} numberOfLines={1}>
              {conversation.profession}
            </Text>
          </View>

          <Pressable
            style={styles.optionsButton}
            onPress={showConversationOptions}
            disabled={managingConversation || sending}
            accessibilityRole="button"
            accessibilityLabel="Administrar conversación"
          >
            <Ionicons
              name="ellipsis-vertical"
              size={21}
              color={C.text}
            />
          </Pressable>

          <View style={styles.brandMark}>
            <FormoLogo size={30} showWordmark={false} />
          </View>
        </View>

        <View style={styles.serviceBanner}>
          <View style={styles.serviceBannerIcon}>
            <Ionicons
              name="shield-checkmark-outline"
              size={17}
              color={Brand.turquoise}
            />
          </View>
          <Text style={styles.serviceBannerText}>
            Conversación sobre un servicio de FORMO
          </Text>
        </View>

        <View style={styles.chatContainer}>
          {conversation.messages.length === 0 ? (
            <View style={styles.emptyContainer}>
              <View style={styles.emptyIcon}>
                <Text style={styles.emptyEmoji}>
                  {conversation.serviceEmoji}
                </Text>
              </View>

              <View style={styles.emptyBadge}>
                <View style={styles.emptyDot} />
                <Text style={styles.emptyBadgeText}>
                  Nueva conversación
                </Text>
              </View>

              <Text style={styles.emptyTitle}>
                ¡Iniciá la conversación!
              </Text>

              <Text style={styles.emptyDescription}>
                Escribile a {conversation.providerName} para consultar
                sobre este servicio, conocer los detalles y coordinar.
              </Text>

              <View style={styles.suggestionCard}>
                <Ionicons
                  name="chatbubble-ellipses-outline"
                  size={18}
                  color={Brand.primary}
                />
                <Text style={styles.suggestionText}>
                  Podés consultar precios, disponibilidad y formas de
                  trabajo.
                </Text>
              </View>
            </View>
          ) : (
            <FlatList
              data={conversation.messages}
              keyExtractor={(item) => item.id}
              renderItem={renderMessage}
              contentContainerStyle={styles.messagesList}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            />
          )}
        </View>

        {error ? (
          <View style={styles.inlineError}>
            <Text style={styles.inlineErrorText}>{error}</Text>
          </View>
        ) : null}

        {managingConversation ? (
          <View style={styles.managementStatus}>
            <ActivityIndicator size="small" color={Brand.primary} />
            <Text style={styles.managementStatusText}>
              Actualizando conversación...
            </Text>
          </View>
        ) : null}

        <View style={styles.inputArea}>
          <View style={styles.inputContainer}>
            <TextInput
              style={styles.textInput}
              placeholder="Escribí un mensaje..."
              placeholderTextColor={C.textSecondary}
              value={messageText}
              onChangeText={setMessageText}
              multiline
              maxLength={2000}
              selectionColor={Brand.primary}
              editable={!sending && !managingConversation}
            />

            <Pressable
              style={[
                styles.sendButton,
                (!messageText.trim() || sending || managingConversation) &&
                  styles.sendButtonDisabled,
              ]}
              onPress={handleSendMessage}
              disabled={
                !messageText.trim() || sending || managingConversation
              }
              accessibilityRole="button"
              accessibilityLabel="Enviar mensaje"
            >
              {sending ? (
                <ActivityIndicator color={Brand.white} size="small" />
              ) : (
                <Ionicons name="send" size={19} color={Brand.white} />
              )}
            </Pressable>
          </View>

          <Text style={styles.inputHint}>
            Comunicáte directamente a través de FORMO.
          </Text>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: C.background,
  },
  keyboardContainer: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
    paddingVertical: 12,
    backgroundColor: C.backgroundElement,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  backIcon: {
    width: 35,
    height: 42,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 7,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: Radius.medium,
    backgroundColor: C.backgroundSelected,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  headerAvatarImage: {
    width: '100%',
    height: '100%',
  },
  avatarEmoji: {
    fontSize: 23,
  },
  headerInfo: {
    flex: 1,
    marginLeft: 10,
  },
  providerName: {
    fontSize: 14,
    fontWeight: '900',
    color: C.text,
  },
  profession: {
    fontSize: 11,
    color: C.textSecondary,
    marginTop: 4,
  },
  optionsButton: {
    width: 34,
    height: 42,
    justifyContent: 'center',
    alignItems: 'center',
  },
  brandMark: {
    marginLeft: 5,
  },
  serviceBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 17,
    paddingVertical: 10,
    backgroundColor: '#E8F8F6',
    gap: 9,
  },
  serviceBannerIcon: {
    width: 27,
    height: 27,
    borderRadius: 9,
    backgroundColor: C.backgroundElement,
    alignItems: 'center',
    justifyContent: 'center',
  },
  serviceBannerText: {
    color: '#286E6B',
    fontSize: 10,
    fontWeight: '700',
  },
  chatContainer: {
    flex: 1,
  },
  messagesList: {
    paddingHorizontal: 15,
    paddingVertical: 20,
  },
  messageRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginBottom: 14,
    gap: 7,
  },
  myMessageRow: {
    justifyContent: 'flex-end',
  },
  theirMessageRow: {
    justifyContent: 'flex-start',
  },
  messageAvatar: {
    width: 26,
    height: 26,
    borderRadius: 10,
    backgroundColor: C.backgroundSelected,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
    overflow: 'hidden',
  },
  messageAvatarImage: {
    width: '100%',
    height: '100%',
  },
  messageBubble: {
    maxWidth: '82%',
    paddingHorizontal: 15,
    paddingVertical: 11,
    borderRadius: 18,
  },
  myMessage: {
    backgroundColor: Brand.primary,
    borderBottomRightRadius: 5,
  },
  theirMessage: {
    backgroundColor: C.backgroundElement,
    borderWidth: 1,
    borderColor: C.border,
    borderBottomLeftRadius: 5,
  },
  messageText: {
    fontSize: 13,
    lineHeight: 20,
  },
  myMessageText: {
    color: Brand.white,
  },
  theirMessageText: {
    color: C.text,
  },
  messageFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
    marginTop: 6,
  },
  messageTime: {
    fontSize: 9,
  },
  myMessageTime: {
    color: '#D5E1FF',
  },
  theirMessageTime: {
    color: C.textSecondary,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 28,
  },
  emptyIcon: {
    width: 88,
    height: 88,
    borderRadius: 29,
    backgroundColor: C.backgroundSelected,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 17,
  },
  emptyEmoji: {
    fontSize: 39,
  },
  emptyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#E8F8F6',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: Radius.full,
    marginBottom: 15,
  },
  emptyDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Brand.turquoise,
  },
  emptyBadgeText: {
    color: '#286E6B',
    fontSize: 10,
    fontWeight: '800',
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: C.text,
    textAlign: 'center',
  },
  emptyDescription: {
    fontSize: 12,
    lineHeight: 20,
    color: C.textSecondary,
    textAlign: 'center',
    marginTop: 9,
  },
  suggestionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    backgroundColor: C.backgroundElement,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: Radius.large,
    marginTop: 23,
  },
  suggestionText: {
    flex: 1,
    color: C.textSecondary,
    fontSize: 11,
    lineHeight: 17,
  },
  inputArea: {
    paddingHorizontal: 13,
    paddingTop: 12,
    paddingBottom: 10,
    backgroundColor: C.backgroundElement,
    borderTopWidth: 1,
    borderTopColor: C.border,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 9,
  },
  textInput: {
    flex: 1,
    minHeight: 47,
    maxHeight: 115,
    backgroundColor: C.background,
    borderRadius: Radius.large,
    borderWidth: 1,
    borderColor: C.border,
    paddingHorizontal: 15,
    paddingVertical: 12,
    fontSize: 13,
    color: C.text,
  },
  sendButton: {
    width: 47,
    height: 47,
    borderRadius: Radius.medium,
    backgroundColor: Brand.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonDisabled: {
    opacity: 0.4,
  },
  inputHint: {
    fontSize: 9,
    color: C.textSecondary,
    marginTop: 8,
    marginLeft: 3,
  },
  managementStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    paddingVertical: 10,
    backgroundColor: C.backgroundElement,
  },
  managementStatusText: {
    color: C.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 25,
  },
  loadingText: {
    color: C.textSecondary,
    fontSize: 12,
    marginTop: 12,
  },
  errorIcon: {
    width: 70,
    height: 70,
    borderRadius: 24,
    backgroundColor: C.backgroundSelected,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: C.text,
    textAlign: 'center',
  },
  errorDescription: {
    fontSize: 12,
    color: C.textSecondary,
    marginTop: 7,
    textAlign: 'center',
    lineHeight: 19,
  },
  backButton: {
    marginTop: 20,
    paddingHorizontal: 22,
    paddingVertical: 13,
    backgroundColor: Brand.primary,
    borderRadius: Radius.medium,
  },
  backButtonText: {
    color: Brand.white,
    fontWeight: '800',
    fontSize: 12,
  },
  secondaryButton: {
    marginTop: 12,
    padding: 12,
  },
  secondaryButtonText: {
    color: Brand.primary,
    fontSize: 12,
    fontWeight: '800',
  },
  inlineError: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: '#FFF0F0',
  },
  inlineErrorText: {
    color: '#A33333',
    fontSize: 11,
  },
});