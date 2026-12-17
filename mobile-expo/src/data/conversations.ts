import AsyncStorage from '@react-native-async-storage/async-storage';

export type ConversationMessage = {
  id: string;
  conversationId: string;
  senderId: string;
  text: string;
  createdAt: string;
};

export type Conversation = {
  id: string;
  serviceId: string;
  providerId: string;
  providerName: string;
  profession: string;
  serviceEmoji: string;
  lastMessage: string;
  updatedAt: string;
  messages: ConversationMessage[];
};

const STORAGE_KEY = '@formo/conversations';
export const CURRENT_USER_ID = 'local-user';

async function readConversations(): Promise<Conversation[]> {
  try {
    const stored = await AsyncStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) as Conversation[] : [];
  } catch {
    return [];
  }
}

async function saveConversations(
  conversations: Conversation[],
): Promise<void> {
  await AsyncStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(conversations),
  );
}

export async function getConversations(): Promise<Conversation[]> {
  const conversations = await readConversations();

  return [...conversations].sort(
    (a, b) =>
      new Date(b.updatedAt).getTime() -
      new Date(a.updatedAt).getTime(),
  );
}

export async function getConversation(
  id: string,
): Promise<Conversation | undefined> {
  const conversations = await readConversations();
  return conversations.find((item) => item.id === id);
}

export async function startConversation(service: {
  id: string;
  name: string;
  profession: string;
  emoji: string;
}): Promise<Conversation> {
  const conversations = await readConversations();

  const existing = conversations.find(
    (item) => item.serviceId === service.id,
  );

  if (existing) {
    return existing;
  }

  const now = new Date().toISOString();

  const conversation: Conversation = {
    id: `conversation-${service.id}`,
    serviceId: service.id,
    providerId: `provider-${service.id}`,
    providerName: service.name,
    profession: service.profession,
    serviceEmoji: service.emoji,
    lastMessage: '',
    updatedAt: now,
    messages: [],
  };

  await saveConversations([conversation, ...conversations]);

  return conversation;
}

export async function sendMessage(
  conversationId: string,
  text: string,
): Promise<Conversation> {
  const cleanText = text.trim();

  if (!cleanText) {
    throw new Error('El mensaje no puede estar vacío.');
  }

  const conversations = await readConversations();

  const index = conversations.findIndex(
    (item) => item.id === conversationId,
  );

  if (index === -1) {
    throw new Error('Conversación no encontrada.');
  }

  const now = new Date().toISOString();

  const message: ConversationMessage = {
    id: `message-${Date.now()}`,
    conversationId,
    senderId: CURRENT_USER_ID,
    text: cleanText,
    createdAt: now,
  };

  const updatedConversation: Conversation = {
    ...conversations[index],
    messages: [...conversations[index].messages, message],
    lastMessage: cleanText,
    updatedAt: now,
  };

  const updatedConversations = [...conversations];
  updatedConversations[index] = updatedConversation;

  await saveConversations(updatedConversations);

  return updatedConversation;
}
