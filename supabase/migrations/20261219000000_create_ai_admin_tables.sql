BEGIN;

CREATE TABLE IF NOT EXISTS public.app_admins (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.app_admins ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.ai_models (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  provider TEXT NOT NULL
    CHECK (provider IN ('openai', 'anthropic', 'google')),
  model_id TEXT NOT NULL,
  is_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (provider, model_id)
);

ALTER TABLE public.ai_models ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.ai_settings (
  id BOOLEAN PRIMARY KEY DEFAULT TRUE CHECK (id = TRUE),
  primary_model_id UUID REFERENCES public.ai_models(id),
  fallback_model_ids UUID[] NOT NULL DEFAULT '{}',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT ai_fallback_count_check
    CHECK (
      cardinality(fallback_model_ids) = 0
      OR cardinality(fallback_model_ids) BETWEEN 2 AND 4
    )
);

ALTER TABLE public.ai_settings ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.ai_request_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  provider TEXT,
  model_id TEXT,
  status TEXT NOT NULL,
  duration_ms INTEGER,
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.ai_request_logs ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.app_admins FROM anon, authenticated;
REVOKE ALL ON public.ai_models FROM anon, authenticated;
REVOKE ALL ON public.ai_settings FROM anon, authenticated;
REVOKE ALL ON public.ai_request_logs FROM anon, authenticated;

COMMIT;
