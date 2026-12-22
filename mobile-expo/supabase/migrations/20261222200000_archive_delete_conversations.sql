
-- =========================================================
-- FORMO: ARCHIVAR, RESTAURAR Y ELIMINAR CONVERSACIONES
-- Estado independiente por participante.
-- No elimina conversaciones ni mensajes físicamente.
-- =========================================================

-- 1. Tabla de estados individuales
CREATE TABLE IF NOT EXISTS public.conversation_user_states (
  conversation_id uuid NOT NULL
    REFERENCES public.conversations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL
    REFERENCES auth.users(id) ON DELETE CASCADE,
  archived_at timestamptz,
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (conversation_id, user_id)
);

CREATE INDEX IF NOT EXISTS conversation_user_states_user_status_idx
  ON public.conversation_user_states (user_id, archived_at, deleted_at);

CREATE INDEX IF NOT EXISTS conversation_user_states_conversation_idx
  ON public.conversation_user_states (conversation_id);

-- 2. Seguridad de la tabla
ALTER TABLE public.conversation_user_states ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS conversation_user_states_select_own
  ON public.conversation_user_states;

CREATE POLICY conversation_user_states_select_own
  ON public.conversation_user_states
  FOR SELECT
  TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    AND (
      (SELECT auth.jwt()) ->> 'is_anonymous'
    ) IS DISTINCT FROM 'true'
  );

REVOKE ALL ON TABLE public.conversation_user_states
  FROM PUBLIC, anon, authenticated;

GRANT SELECT ON TABLE public.conversation_user_states
  TO authenticated;


-- 3. Archivar o restaurar una conversación propia
CREATE OR REPLACE FUNCTION public.archive_own_conversation(
  p_conversation_id uuid,
  p_archived boolean
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  current_user_id uuid;
BEGIN
  current_user_id := auth.uid();

  IF current_user_id IS NULL THEN
    RAISE EXCEPTION 'Necesitás iniciar sesión.';
  END IF;

  IF auth.jwt() ->> 'is_anonymous' = 'true' THEN
    RAISE EXCEPTION 'Necesitás una cuenta registrada.';
  END IF;

  IF p_archived IS NULL THEN
    RAISE EXCEPTION 'El estado de archivo no es válido.';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.conversations c
    WHERE c.id = p_conversation_id
      AND (
        c.customer_id = current_user_id
        OR c.provider_id = current_user_id
      )
  ) THEN
    RAISE EXCEPTION 'No tenés permiso para modificar esta conversación.';
  END IF;

  INSERT INTO public.conversation_user_states (
    conversation_id,
    user_id,
    archived_at
  )
  VALUES (
    p_conversation_id,
    current_user_id,
    CASE WHEN p_archived THEN now() ELSE NULL END
  )
  ON CONFLICT (conversation_id, user_id)
  DO UPDATE SET
    archived_at = EXCLUDED.archived_at,
    updated_at = now();
END;
$function$;


-- 4. Eliminar una conversación de la bandeja propia
-- No elimina mensajes ni la conversación original.
CREATE OR REPLACE FUNCTION public.delete_own_conversation(
  p_conversation_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  current_user_id uuid;
BEGIN
  current_user_id := auth.uid();

  IF current_user_id IS NULL THEN
    RAISE EXCEPTION 'Necesitás iniciar sesión.';
  END IF;

  IF auth.jwt() ->> 'is_anonymous' = 'true' THEN
    RAISE EXCEPTION 'Necesitás una cuenta registrada.';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.conversations c
    WHERE c.id = p_conversation_id
      AND (
        c.customer_id = current_user_id
        OR c.provider_id = current_user_id
      )
  ) THEN
    RAISE EXCEPTION 'No tenés permiso para eliminar esta conversación.';
  END IF;

  INSERT INTO public.conversation_user_states (
    conversation_id,
    user_id,
    archived_at,
    deleted_at
  )
  VALUES (
    p_conversation_id,
    current_user_id,
    NULL,
    now()
  )
  ON CONFLICT (conversation_id, user_id)
  DO UPDATE SET
    archived_at = NULL,
    deleted_at = now(),
    updated_at = now();
END;
$function$;


-- 5. Actualizar envío de mensajes.
-- Un mensaje nuevo reactiva la conversación para ambos participantes.
CREATE OR REPLACE FUNCTION public.send_conversation_message(
  p_conversation_id uuid,
  p_text text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  current_user_id uuid;
  clean_text text;
  new_message_id uuid;
BEGIN
  current_user_id := auth.uid();
  clean_text := TRIM(p_text);

  IF current_user_id IS NULL THEN
    RAISE EXCEPTION 'Necesitás iniciar sesión.';
  END IF;

  IF auth.jwt() ->> 'is_anonymous' = 'true' THEN
    RAISE EXCEPTION 'Necesitás una cuenta registrada para enviar mensajes.';
  END IF;

  IF clean_text IS NULL OR clean_text = '' THEN
    RAISE EXCEPTION 'El mensaje no puede estar vacío.';
  END IF;

  IF char_length(clean_text) > 2000 THEN
    RAISE EXCEPTION 'El mensaje supera el límite permitido.';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.conversations c
    WHERE c.id = p_conversation_id
      AND (
        c.customer_id = current_user_id
        OR c.provider_id = current_user_id
      )
  ) THEN
    RAISE EXCEPTION 'No tenés permiso para enviar mensajes en esta conversación.';
  END IF;

  INSERT INTO public.messages (
    conversation_id,
    sender_id,
    body
  )
  VALUES (
    p_conversation_id,
    current_user_id,
    clean_text
  )
  RETURNING id INTO new_message_id;

  UPDATE public.conversations
  SET
    last_message = clean_text,
    updated_at = now()
  WHERE id = p_conversation_id;

  UPDATE public.conversation_user_states s
  SET
    archived_at = NULL,
    deleted_at = NULL,
    updated_at = now()
  WHERE s.conversation_id = p_conversation_id
    AND s.user_id IN (
      SELECT c.customer_id
      FROM public.conversations c
      WHERE c.id = p_conversation_id

      UNION

      SELECT c.provider_id
      FROM public.conversations c
      WHERE c.id = p_conversation_id
    );

  RETURN new_message_id;
END;
$function$;


-- 6. Actualizar inicio de conversación.
-- Si el cliente vuelve a contactar al profesional,
-- la conversación existente vuelve a estar activa para ambos.
CREATE OR REPLACE FUNCTION public.start_service_conversation(
  p_service_id uuid
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  current_user_id uuid;
  service_record record;
  customer_display_name text;
  conversation_id uuid;
BEGIN
  current_user_id := auth.uid();

  IF current_user_id IS NULL THEN
    RAISE EXCEPTION 'Necesitás iniciar sesión.';
  END IF;

  IF auth.jwt() ->> 'is_anonymous' = 'true' THEN
    RAISE EXCEPTION 'Necesitás crear una cuenta para contactar profesionales.';
  END IF;

  SELECT
    s.id,
    s.owner_id,
    s.name,
    s.profession,
    s.emoji,
    s.is_active
  INTO service_record
  FROM public.services s
  WHERE s.id = p_service_id;

  IF NOT FOUND OR service_record.is_active IS NOT TRUE THEN
    RAISE EXCEPTION 'El servicio ya no está disponible.';
  END IF;

  IF service_record.owner_id = current_user_id THEN
    RAISE EXCEPTION 'No podés iniciar una conversación con vos mismo.';
  END IF;

  SELECT COALESCE(
    NULLIF(
      TRIM(
        COALESCE(p.first_name, '') || ' ' ||
        COALESCE(p.last_name, '')
      ),
      ''
    ),
    NULLIF(TRIM(p.full_name), ''),
    'Usuario FORMO'
  )
  INTO customer_display_name
  FROM public.profiles p
  WHERE p.id = current_user_id;

  IF customer_display_name IS NULL THEN
    RAISE EXCEPTION 'No se encontró tu perfil.';
  END IF;

  INSERT INTO public.conversations (
    service_id,
    customer_id,
    provider_id,
    customer_name,
    provider_name,
    profession,
    service_emoji
  )
  VALUES (
    service_record.id,
    current_user_id,
    service_record.owner_id,
    customer_display_name,
    service_record.name,
    service_record.profession,
    COALESCE(service_record.emoji, '🛠️')
  )
  ON CONFLICT (service_id, customer_id)
  DO NOTHING;

  SELECT c.id
  INTO conversation_id
  FROM public.conversations c
  WHERE c.service_id = p_service_id
    AND c.customer_id = current_user_id;

  IF conversation_id IS NULL THEN
    RAISE EXCEPTION 'No se pudo recuperar la conversación.';
  END IF;

  UPDATE public.conversation_user_states s
  SET
    archived_at = NULL,
    deleted_at = NULL,
    updated_at = now()
  WHERE s.conversation_id = conversation_id
    AND s.user_id IN (
      current_user_id,
      service_record.owner_id
    );

  RETURN conversation_id;
END;
$function$;


-- 7. Permisos de ejecución de las funciones
REVOKE ALL ON FUNCTION public.archive_own_conversation(uuid, boolean)
  FROM PUBLIC, anon;

REVOKE ALL ON FUNCTION public.delete_own_conversation(uuid)
  FROM PUBLIC, anon;

REVOKE ALL ON FUNCTION public.send_conversation_message(uuid, text)
  FROM PUBLIC, anon;

REVOKE ALL ON FUNCTION public.start_service_conversation(uuid)
  FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.archive_own_conversation(uuid, boolean)
  TO authenticated;

GRANT EXECUTE ON FUNCTION public.delete_own_conversation(uuid)
  TO authenticated;

GRANT EXECUTE ON FUNCTION public.send_conversation_message(uuid, text)
  TO authenticated;

GRANT EXECUTE ON FUNCTION public.start_service_conversation(uuid)
  TO authenticated;
