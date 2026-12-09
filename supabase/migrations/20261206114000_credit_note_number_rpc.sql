CREATE OR REPLACE FUNCTION public.next_aryhills_credit_note_number()
RETURNS text LANGUAGE sql VOLATILE SECURITY DEFINER
SET search_path=public AS $$
  SELECT 'ARY-CN-' || to_char(now() AT TIME ZONE 'Africa/Lagos','YYYY') || '-' ||
    lpad(nextval('public.aryhills_credit_note_seq')::text,7,'0');
$$;
REVOKE ALL ON FUNCTION public.next_aryhills_credit_note_number() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.next_aryhills_credit_note_number() TO service_role;
