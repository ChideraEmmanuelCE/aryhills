ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS expires_at timestamptz;
CREATE UNIQUE INDEX IF NOT EXISTS payments_one_pending_reservation_idx ON public.payments(reservation_id)
 WHERE reservation_id IS NOT NULL AND status='pending';
CREATE UNIQUE INDEX IF NOT EXISTS payments_one_pending_event_booking_idx ON public.payments(event_booking_id)
 WHERE event_booking_id IS NOT NULL AND status='pending';
CREATE OR REPLACE FUNCTION private.prevent_receipt_mutation()
RETURNS trigger LANGUAGE plpgsql SET search_path=public,private AS $$
BEGIN
 IF TG_OP='DELETE' THEN RAISE EXCEPTION 'Issued receipts are immutable. Issue an adjustment or credit note instead.'; END IF;
 IF (to_jsonb(NEW)-'email_status'-'emailed_at') IS DISTINCT FROM (to_jsonb(OLD)-'email_status'-'emailed_at') THEN
  RAISE EXCEPTION 'Issued receipt content is immutable. Issue an adjustment or credit note instead.';
 END IF;
 RETURN NEW;
END; $$;
CREATE OR REPLACE FUNCTION public.next_aryhills_receipt_number()
RETURNS text LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path=public,private AS $$
 SELECT private.next_aryhills_receipt_number();
$$;
REVOKE ALL ON FUNCTION public.next_aryhills_receipt_number() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.next_aryhills_receipt_number() TO service_role;
CREATE OR REPLACE FUNCTION public.settle_aryhills_payment(
 p_payment_id uuid,p_gateway_reference text,p_gateway_transaction_id text,p_method text,p_receipt_number text,p_storage_path text
) RETURNS jsonb LANGUAGE sql SECURITY DEFINER SET search_path=public,private AS $$
 SELECT private.settle_aryhills_payment(p_payment_id,p_gateway_reference,p_gateway_transaction_id,p_method,p_receipt_number,p_storage_path);
$$;
REVOKE ALL ON FUNCTION public.settle_aryhills_payment(uuid,text,text,text,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.settle_aryhills_payment(uuid,text,text,text,text,text) TO service_role;
