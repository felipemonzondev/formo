BEGIN;

-- =========================================================
-- Verificar si el usuario actual es administrador
-- =========================================================

CREATE OR REPLACE FUNCTION public.is_current_user_admin()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.app_admins AS admins
    WHERE admins.user_id = (SELECT auth.uid())
  );
$$;

REVOKE ALL ON FUNCTION public.is_current_user_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_current_user_admin() FROM anon;

GRANT EXECUTE ON FUNCTION public.is_current_user_admin() TO authenticated;


-- =========================================================
-- Listar usuarios para el panel administrativo
-- =========================================================

CREATE OR REPLACE FUNCTION public.admin_list_users(
  p_search TEXT DEFAULT NULL,
  p_limit INTEGER DEFAULT 20,
  p_offset INTEGER DEFAULT 0
)
RETURNS TABLE (
  user_id UUID,
  full_name TEXT,
  account_type TEXT,
  created_at TIMESTAMPTZ
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_search TEXT;
  v_limit INTEGER;
  v_offset INTEGER;
BEGIN
  IF auth.uid() IS NULL
     OR NOT public.is_current_user_admin() THEN
    RAISE EXCEPTION 'Acceso administrativo denegado'
      USING ERRCODE = '42501';
  END IF;

  v_search := NULLIF(TRIM(p_search), '');
  v_limit := LEAST(GREATEST(COALESCE(p_limit, 20), 1), 50);
  v_offset := GREATEST(COALESCE(p_offset, 0), 0);

  RETURN QUERY
  SELECT
    p.id,
    COALESCE(
      NULLIF(TRIM(p.full_name), ''),
      NULLIF(TRIM(CONCAT_WS(' ', p.first_name, p.last_name)), ''),
      'Usuario sin nombre'
    ),
    p.account_type,
    p.created_at
  FROM public.profiles AS p
  WHERE
    v_search IS NULL
    OR COALESCE(p.full_name, '') ILIKE '%' || v_search || '%'
    OR CONCAT_WS(' ', p.first_name, p.last_name)
       ILIKE '%' || v_search || '%'
  ORDER BY p.created_at DESC
  LIMIT v_limit
  OFFSET v_offset;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_list_users(TEXT, INTEGER, INTEGER) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_list_users(TEXT, INTEGER, INTEGER) FROM anon;

GRANT EXECUTE ON FUNCTION public.admin_list_users(TEXT, INTEGER, INTEGER) TO authenticated;

COMMIT;