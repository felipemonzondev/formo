BEGIN;

REVOKE EXECUTE ON FUNCTION public.register_for_event(UUID)
FROM PUBLIC, anon;

REVOKE EXECUTE ON FUNCTION public.cancel_event_registration(UUID)
FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.register_for_event(UUID)
TO authenticated;

GRANT EXECUTE ON FUNCTION public.cancel_event_registration(UUID)
TO authenticated;

DROP POLICY IF EXISTS "Users can create their own events"
ON public.events;

CREATE POLICY "Users can create their own events"
ON public.events
FOR INSERT
TO authenticated
WITH CHECK (
  organizer_id = (SELECT auth.uid())
  AND COALESCE(
    (SELECT (auth.jwt() ->> 'is_anonymous')::boolean),
    false
  ) = false
);

DROP POLICY IF EXISTS "Users can update their own events"
ON public.events;

CREATE POLICY "Users can update their own events"
ON public.events
FOR UPDATE
TO authenticated
USING (
  organizer_id = (SELECT auth.uid())
  AND COALESCE(
    (SELECT (auth.jwt() ->> 'is_anonymous')::boolean),
    false
  ) = false
)
WITH CHECK (
  organizer_id = (SELECT auth.uid())
  AND COALESCE(
    (SELECT (auth.jwt() ->> 'is_anonymous')::boolean),
    false
  ) = false
);

DROP POLICY IF EXISTS "Users can delete their own events"
ON public.events;

CREATE POLICY "Users can delete their own events"
ON public.events
FOR DELETE
TO authenticated
USING (
  organizer_id = (SELECT auth.uid())
  AND COALESCE(
    (SELECT (auth.jwt() ->> 'is_anonymous')::boolean),
    false
  ) = false
);

COMMIT;
