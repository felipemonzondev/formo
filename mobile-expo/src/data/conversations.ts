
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
  providerAvatarUrl: string | null;
  profession: string;
  serviceEmoji: string;
  lastMessage: string;
  updatedAt: string;
  messages: ConversationMessage[];
  archived: boolean;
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

type ConversationStateRow = {
  conversation_id: string;
  archived_at: string | null;
  deleted_at: string | null;
};

type MessageRow = {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  created_at: string;
};

type ProfileAvatarRow = {
  user_id: string;
  avatar_path: string;
};

const CONVERSATION_FIELDS =
  'id, service_id, customer_id, provider_id, customer_name, provider_name, profession, service_emoji, last_message, updated_at';

function normalizeId(value: string): string {
  return typeof value === 'string' ? value.trim() : '';
}

function getAvatarPublicUrl(path: string): string {
  const { data } = supabase.storage
    .from('profile-avatars')
    .getPublicUrl(path);

  return data.publicUrl;
}

async function getAvatarUrls(
  userIds: string[],
): Promise<Map<string, string>> {
  const uniqueIds = [...new Set(userIds.filter(Boolean))];

  if (uniqueIds.length === 0) {
    return new Map();
  }

  const { data, error } = await supabase
    .from('profile_avatars')
    .select('user_id, avatar_path')
    .in('user_id', uniqueIds);

  if (error) {
    throw new Error(error.message);
  }

  const avatars = (data || []) as ProfileAvatarRow[];

  return new Map(
    avatars.map((avatar) => [
      avatar.user_id,
      getAvatarPublicUrl(avatar.avatar_path),
    ]),
  );
}

function mapConversation(
  row: ConversationRow,
  state: ConversationStateRow | null,
  currentUserId: string,
  avatarUrl: string | null = null,
  messages: ConversationMessage[] = [],
): Conversation {
  const isProvider = row.provider_id === currentUserId;

  return {
    id: row.id,
    serviceId: row.service_id,
    providerId: isProvider ? row.customer_id : row.provider_id,
    providerName: isProvider ? row.customer_name : row.provider_name,
    providerAvatarUrl: avatarUrl,
    profession: row.profession,
    serviceEmoji: row.service_emoji || '💼',
    lastMessage: row.last_message || '',
    updatedAt: row.updated_at,
    messages,
    archived: state?.archived_at != null,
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

async function getOwnConversationStates(
  currentUserId: string,
): Promise<ConversationStateRow[]> {
  const { data, error } = await supabase
    .from('conversation_user_states')
    .select('conversation_id, archived_at, deleted_at')
    .eq('user_id', currentUserId);

  if (error) {
    throw new Error(error.message);
  }

  return (data || []) as ConversationStateRow[];
}

export async function getCurrentUserId(): Promise<string> {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error) {
    throw new Error(error.message);
  }

  if (!user) {
    throw new Error('Necesitás iniciar sesión para utilizar los mensajes.');
  }

  if (user.is_anonymous) {
    throw new Error('Necesitás crear una cuenta para utilizar los mensajes.');
  }

  return user.id;
}

export async function getConversations(
  archivedOnly = false,
): Promise<Conversation[]> {
  const currentUserId = await getCurrentUserId();

  const { data, error } = await supabase
    .from('conversations')
    .select(CONVERSATION_FIELDS)
    .or(
      `customer_id.eq.${currentUserId},provider_id.eq.${currentUserId}`,
    )
    .order('updated_at', { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  const rows = (data || []) as unknown as ConversationRow[];
  const states = await getOwnConversationStates(currentUserId);

  const statesByConversation = new Map(
    states.map((state) => [state.conversation_id, state]),
  );

  const visibleRows = rows.filter((row) => {
    const state = statesByConversation.get(row.id);

    if (state?.deleted_at != null) {
      return false;
    }

    const isArchived = state?.archived_at != null;

    return archivedOnly ? isArchived : !isArchived;
  });

  const otherParticipantIds = visibleRows.map((row) =>
    row.provider_id === currentUserId
      ? row.customer_id
      : row.provider_id,
  );

  const avatarUrls = await getAvatarUrls(otherParticipantIds);

  return visibleRows.map((row) => {
    const otherParticipantId =
      row.provider_id === currentUserId
        ? row.customer_id
        : row.provider_id;

    return mapConversation(
      row,
      statesByConversation.get(row.id) || null,
      currentUserId,
      avatarUrls.get(otherParticipantId) || null,
    );
  });
}

export async function getConversation(
  id: string,
): Promise<Conversation | undefined> {
  const conversationId = normalizeId(id);

  if (!conversationId) {
    return undefined;
  }

  const currentUserId = await getCurrentUserId();

  const { data: conversationData, error: conversationError } =
    await supabase
      .from('conversations')
      .select(CONVERSATION_FIELDS)
      .eq('id', conversationId)
      .maybeSingle();

  if (conversationError) {
    throw new Error(conversationError.message);
  }

  if (!conversationData) {
    return undefined;
  }

  const row = conversationData as unknown as ConversationRow;

  if (
    row.customer_id !== currentUserId &&
    row.provider_id !== currentUserId
  ) {
    throw new Error('No tenés permiso para acceder a esta conversación.');
  }

  const { data: stateData, error: stateError } = await supabase
    .from('conversation_user_states')
    .select('conversation_id, archived_at, deleted_at')
    .eq('conversation_id', conversationId)
    .eq('user_id', currentUserId)
    .maybeSingle();

  if (stateError) {
    throw new Error(stateError.message);
  }

  const state = (stateData || null) as ConversationStateRow | null;

  if (state?.deleted_at != null) {
    return undefined;
  }

  const otherParticipantId =
    row.provider_id === currentUserId
      ? row.customer_id
      : row.provider_id;

  const avatarUrls = await getAvatarUrls([otherParticipantId]);

  const { data: messagesData, error: messagesError } =
    await supabase
      .from('messages')
      .select('id, conversation_id, sender_id, body, created_at')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true });

  if (messagesError) {
    throw new Error(messagesError.message);
  }

  const messages = (messagesData || []).map((message) =>
    mapMessage(message as MessageRow),
  );

  return mapConversation(
    row,
    state,
    currentUserId,
    avatarUrls.get(otherParticipantId) || null,
    messages,
  );
}

export async function startConversation(
  serviceId: string,
): Promise<Conversation> {
  const normalizedServiceId = normalizeId(serviceId);

  if (!normalizedServiceId) {
    throw new Error('El servicio no es válido.');
  }

  await getCurrentUserId();

  const { data, error } = await supabase.rpc(
    'start_service_conversation',
    {
      p_service_id: normalizedServiceId,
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
  const normalizedConversationId = normalizeId(conversationId);
  const cleanText = text.trim();

  if (!normalizedConversationId) {
    throw new Error('La conversación no es válida.');
  }

  if (!cleanText) {
    throw new Error('El mensaje no puede estar vacío.');
  }

  if (cleanText.length > 2000) {
    throw new Error('El mensaje supera el límite de 2000 caracteres.');
  }

  await getCurrentUserId();

  const { error } = await supabase.rpc(
    'send_conversation_message',
    {
      p_conversation_id: normalizedConversationId,
      p_text: cleanText,
    },
  );

  if (error) {
    throw new Error(error.message);
  }

  const conversation = await getConversation(
    normalizedConversationId,
  );

  if (!conversation) {
    throw new Error('No se pudo recuperar la conversación actualizada.');
  }

  return conversation;
}

export async function setConversationArchived(
  conversationId: string,
  archived: boolean,
): Promise<void> {
  const normalizedId = normalizeId(conversationId);

  if (!normalizedId) {
    throw new Error('La conversación no es válida.');
  }

  await getCurrentUserId();

  const { error } = await supabase.rpc(
    'archive_own_conversation',
    {
      p_conversation_id: normalizedId,
      p_archived: archived,
    },
  );

  if (error) {
    throw new Error(error.message);
  }
}

export async function deleteConversation(
  conversationId: string,
): Promise<void> {
  const normalizedId = normalizeId(conversationId);

  if (!normalizedId) {
    throw new Error('La conversación no es válida.');
  }

  await getCurrentUserId();

  const { error } = await supabase.rpc(
    'delete_own_conversation',
    {
      p_conversation_id: normalizedId,
    },
  );

  if (error) {
    throw new Error(error.message);
  }
}

export function subscribeToConversation(
  conversationId: string,
  onChange: () => void,
): () => void {
  const normalizedId = normalizeId(conversationId);

  if (!normalizedId) {
    return () => {};
  }

  const channel = supabase
    .channel(`conversation-${normalizedId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `conversation_id=eq.${normalizedId}`,
      },
      () => onChange(),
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
      () => onChange(),
    )
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'conversation_user_states',
      },
      () => onChange(),
    )
    .subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}
