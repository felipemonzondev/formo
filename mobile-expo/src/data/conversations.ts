
import { supabase } from '@/lib/supabase';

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

type ConversationRow = {
  id: string;
  service_id: string;
  customer_id: string;
  provider_id: string;
  customer_name: string;
  provider_name: string;
  profession: string;
  service_emoji: string;
  last_message: string | null;
  updated_at: string;
};

type MessageRow = {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  created_at: string;
};

export async function getCurrentUserId(): Promise<string> {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error) {
    throw new Error(error.message);
  }

  if (!user) {
    throw new Error('No hay una sesión iniciada.');
  }

  return user.id;
}

function mapConversation(
  row: ConversationRow,
  currentUserId: string,
  messages: ConversationMessage[] = [],
): Conversation {
  const isProvider = row.provider_id === currentUserId;

  return {
    id: row.id,
    serviceId: row.service_id,
    providerId: isProvider ? row.customer_id : row.provider_id,
    providerName: isProvider ? row.customer_name : row.provider_name,
    profession: row.profession,
    serviceEmoji: row.service_emoji || '💼',
    lastMessage: row.last_message || '',
    updatedAt: row.updated_at,
    messages,
  };
}

function mapMessage(row: MessageRow): ConversationMessage {
  return {
    id: row.id,
    conversationId: row.conversation_id,
    senderId: row.sender_id,
    text: row.body,
    createdAt: row.created_at,
  };
}

export async function getConversations(): Promise<Conversation[]> {
  const currentUserId = await getCurrentUserId();

  const { data, error } = await supabase
    .from('conversations')
    .select(
      'id, service_id, customer_id, provider_id, customer_name, provider_name, profession, service_emoji, last_message, updated_at',
    )
    .order('updated_at', { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return (data || []).map((row) =>
    mapConversation(row as ConversationRow, currentUserId),
  );
}

export async function getConversation(
  id: string,
): Promise<Conversation | undefined> {
  if (!id) {
    return undefined;
  }

  const currentUserId = await getCurrentUserId();

  const { data: conversationData, error: conversationError } =
    await supabase
      .from('conversations')
      .select(
        'id, service_id, customer_id, provider_id, customer_name, provider_name, profession, service_emoji, last_message, updated_at',
      )
      .eq('id', id)
      .maybeSingle();

  if (conversationError) {
    throw new Error(conversationError.message);
  }

  if (!conversationData) {
    return undefined;
  }

  const { data: messagesData, error: messagesError } =
    await supabase
      .from('messages')
      .select('id, conversation_id, sender_id, body, created_at')
      .eq('conversation_id', id)
      .order('created_at', { ascending: true });

  if (messagesError) {
    throw new Error(messagesError.message);
  }

  const messages = (messagesData || []).map((row) =>
    mapMessage(row as MessageRow),
  );

  return mapConversation(
    conversationData as ConversationRow,
    currentUserId,
    messages,
  );
}

export async function startConversation(
  serviceId: string,
): Promise<Conversation> {
  if (!serviceId) {
    throw new Error('El servicio no es válido.');
  }

  const { data, error } = await supabase.rpc(
    'start_service_conversation',
    {
      p_service_id: serviceId,
    },
  );

  if (error) {
    throw new Error(error.message);
  }

  if (!data) {
    throw new Error('No se pudo crear la conversación.');
  }

  const conversation = await getConversation(String(data));

  if (!conversation) {
    throw new Error('No se pudo recuperar la conversación creada.');
  }

  return conversation;
}

export async function sendMessage(
  conversationId: string,
  text: string,
): Promise<Conversation> {
  if (!conversationId) {
    throw new Error('La conversación no es válida.');
  }

  const cleanText = text.trim();

  if (!cleanText) {
    throw new Error('El mensaje no puede estar vacío.');
  }

  if (cleanText.length > 2000) {
    throw new Error('El mensaje supera el límite de 2000 caracteres.');
  }

  const { error } = await supabase.rpc(
    'send_conversation_message',
    {
      p_conversation_id: conversationId,
      p_text: cleanText,
    },
  );

  if (error) {
    throw new Error(error.message);
  }

  const conversation = await getConversation(conversationId);

  if (!conversation) {
    throw new Error('No se pudo recuperar la conversación actualizada.');
  }

  return conversation;
}

export function subscribeToConversation(
  conversationId: string,
  onChange: () => void,
): () => void {
  const channel = supabase
    .channel(`conversation-${conversationId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `conversation_id=eq.${conversationId}`,
      },
      () => {
        onChange();
      },
    )
    .subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}

export function subscribeToConversations(
  onChange: () => void,
): () => void {
  const channel = supabase
    .channel('conversations-list')
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'conversations',
      },
      () => {
        onChange();
      },
    )
    .subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}
