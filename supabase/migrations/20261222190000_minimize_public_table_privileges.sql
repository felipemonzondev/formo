BEGIN;

-- BUSINESS: lectura pública; escritura solo para usuarios autenticados.
REVOKE ALL PRIVILEGES ON TABLE public.businesses FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.businesses TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.businesses TO authenticated;

-- EVENTS: lectura pública; escritura solo para usuarios autenticados.
REVOKE ALL PRIVILEGES ON TABLE public.events FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.events TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.events TO authenticated;

-- EVENT PARTICIPANTS: lectura controlada por RLS; escritura mediante RPC.
REVOKE ALL PRIVILEGES ON TABLE public.event_participants FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.event_participants TO authenticated;

-- MARKET POSTS: lectura pública; escritura autenticada.
REVOKE ALL PRIVILEGES ON TABLE public.market_posts FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.market_posts TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.market_posts TO authenticated;

-- MARKET POST MEDIA: lectura pública; escritura autenticada.
REVOKE ALL PRIVILEGES ON TABLE public.market_post_media FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.market_post_media TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.market_post_media TO authenticated;

-- CONVERSATIONS: lectura autenticada; escritura mediante RPC.
REVOKE ALL PRIVILEGES ON TABLE public.conversations FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.conversations TO authenticated;

-- MESSAGES: lectura autenticada; escritura mediante RPC.
REVOKE ALL PRIVILEGES ON TABLE public.messages FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.messages TO authenticated;

-- PROFILES: lectura autenticada; modificaciones mediante funciones controladas.
REVOKE ALL PRIVILEGES ON TABLE public.profiles FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.profiles TO authenticated;

-- SERVICES: lectura y administración autenticada.
REVOKE ALL PRIVILEGES ON TABLE public.services FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.services TO authenticated;

-- Tablas administrativas y de IA: sin acceso directo desde clientes.
REVOKE ALL PRIVILEGES ON TABLE
  public.ai_models,
  public.ai_request_logs,
  public.ai_settings,
  public.app_admins
FROM PUBLIC, anon, authenticated;

COMMIT;
