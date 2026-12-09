-- These SECURITY DEFINER routines are trigger-only. Keep them unavailable as public RPCs.
REVOKE ALL ON FUNCTION public.create_checkout_turnover_task() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.log_ari_extended_activity() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.log_ari_hotel_activity() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.release_room_after_housekeeping() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_checkout_turnover_task() TO service_role;
GRANT EXECUTE ON FUNCTION public.log_ari_extended_activity() TO service_role;
GRANT EXECUTE ON FUNCTION public.log_ari_hotel_activity() TO service_role;
GRANT EXECUTE ON FUNCTION public.release_room_after_housekeeping() TO service_role;