-- Aryhills integrated payments, receipts and Ari payment-event outbox.
ALTER TABLE public.event_bookings
  ADD COLUMN IF NOT EXISTS confirmation_code text,
  ADD COLUMN IF NOT EXISTS payment_status public.payment_status NOT NULL DEFAULT 'pending';
UPDATE public.event_bookings
SET confirmation_code = upper(substr(encode(extensions.gen_random_bytes(8), 'hex'), 1, 10))
WHERE confirmation_code IS NULL;
ALTER TABLE public.event_bookings ALTER COLUMN confirmation_code SET NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS event_bookings_confirmation_code_key ON public.event_bookings(confirmation_code);

ALTER TABLE public.payments
  ALTER COLUMN reservation_id DROP NOT NULL,
  ADD COLUMN IF NOT EXISTS event_booking_id uuid REFERENCES public.event_bookings(id),
  ADD COLUMN IF NOT EXISTS idempotency_key text,
  ADD COLUMN IF NOT EXISTS payment_mode text NOT NULL DEFAULT 'full' CHECK (payment_mode IN ('full','deposit')),
  ADD COLUMN IF NOT EXISTS gateway_transaction_id text,
  ADD COLUMN IF NOT EXISTS checkout_url text,
  ADD COLUMN IF NOT EXISTS access_code text,
  ADD COLUMN IF NOT EXISTS failure_code text,
  ADD COLUMN IF NOT EXISTS failure_message text,
  ADD COLUMN IF NOT EXISTS refunded_amount numeric(14,2) NOT NULL DEFAULT 0 CHECK (refunded_amount >= 0),
  ADD COLUMN IF NOT EXISTS reconciliation_status text NOT NULL DEFAULT 'not_required'
    CHECK (reconciliation_status IN ('not_required','awaiting_review','verified','rejected')),
  ADD COLUMN IF NOT EXISTS reconciled_by uuid REFERENCES public.staff_profiles(id),
  ADD COLUMN IF NOT EXISTS reconciled_at timestamptz,
  ADD COLUMN IF NOT EXISTS balance_due_at date,
  ADD COLUMN IF NOT EXISTS metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now(),
  ADD CONSTRAINT payments_booking_target_check CHECK (
    (reservation_id IS NOT NULL AND event_booking_id IS NULL) OR
    (reservation_id IS NULL AND event_booking_id IS NOT NULL)
  );
CREATE UNIQUE INDEX IF NOT EXISTS payments_idempotency_key_key ON public.payments(idempotency_key) WHERE idempotency_key IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS payments_provider_reference_key ON public.payments(provider,provider_reference) WHERE provider_reference IS NOT NULL;
CREATE INDEX IF NOT EXISTS payments_status_created_idx ON public.payments(status,created_at DESC);
CREATE INDEX IF NOT EXISTS payments_event_booking_idx ON public.payments(event_booking_id);

CREATE SEQUENCE IF NOT EXISTS public.aryhills_receipt_number_seq START 1;
CREATE TABLE IF NOT EXISTS public.payment_settings (
  id boolean PRIMARY KEY DEFAULT true CHECK (id = true),
  payment_mode text NOT NULL DEFAULT 'full' CHECK (payment_mode IN ('full','deposit')),
  deposit_type text NOT NULL DEFAULT 'percentage' CHECK (deposit_type IN ('percentage','fixed')),
  deposit_value numeric(14,2) NOT NULL DEFAULT 30 CHECK (deposit_value > 0),
  primary_gateway text NOT NULL DEFAULT 'paystack' CHECK (primary_gateway IN ('paystack','flutterwave')),
  fallback_enabled boolean NOT NULL DEFAULT true,
  updated_by uuid REFERENCES public.staff_profiles(id),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (deposit_type <> 'percentage' OR deposit_value <= 100)
);
INSERT INTO public.payment_settings(id) VALUES (true) ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.payment_receipts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  receipt_number text NOT NULL UNIQUE,
  payment_id uuid NOT NULL UNIQUE REFERENCES public.payments(id),
  reservation_id uuid REFERENCES public.reservations(id),
  event_booking_id uuid REFERENCES public.event_bookings(id),
  guest_name text NOT NULL,
  booking_reference text NOT NULL,
  item_description text NOT NULL,
  stay_start date,
  stay_end date,
  amount_paid numeric(14,2) NOT NULL CHECK (amount_paid > 0),
  amount_outstanding numeric(14,2) NOT NULL DEFAULT 0 CHECK (amount_outstanding >= 0),
  balance_due_at date,
  currency char(3) NOT NULL DEFAULT 'NGN' CHECK (currency = 'NGN'),
  payment_method text,
  gateway text NOT NULL,
  gateway_reference text NOT NULL,
  issued_at timestamptz NOT NULL DEFAULT now(),
  storage_path text NOT NULL,
  email_status text NOT NULL DEFAULT 'pending' CHECK (email_status IN ('pending','sent','failed')),
  emailed_at timestamptz,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  CHECK ((reservation_id IS NOT NULL AND event_booking_id IS NULL) OR
         (reservation_id IS NULL AND event_booking_id IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS payment_receipts_booking_reference_idx ON public.payment_receipts(booking_reference);

CREATE TABLE IF NOT EXISTS public.ari_payment_outbox (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type text NOT NULL CHECK (event_type IN ('payment.initiated','payment.succeeded','payment.failed','payment.refunded','receipt.issued')),
  booking_reference text NOT NULL,
  guest_name text NOT NULL,
  amount numeric(14,2) NOT NULL DEFAULT 0,
  currency char(3) NOT NULL DEFAULT 'NGN',
  status text NOT NULL,
  gateway_reference text,
  receipt_number text,
  receipt_url text,
  reason_code text,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  delivery_status text NOT NULL DEFAULT 'pending' CHECK (delivery_status IN ('pending','delivered','failed')),
  attempts integer NOT NULL DEFAULT 0,
  next_attempt_at timestamptz NOT NULL DEFAULT now(),
  last_attempt_at timestamptz,
  last_http_status integer,
  last_error text,
  delivered_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ari_payment_outbox_due_idx ON public.ari_payment_outbox(next_attempt_at) WHERE delivery_status <> 'delivered';

CREATE TABLE IF NOT EXISTS public.payment_webhook_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  gateway text NOT NULL,
  event_reference text NOT NULL,
  event_type text NOT NULL,
  payload_hash text NOT NULL,
  processed_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(gateway,event_reference)
);

ALTER TABLE public.payment_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ari_payment_outbox ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_webhook_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.payment_settings,public.payment_receipts,public.ari_payment_outbox,public.payment_webhook_events FROM anon,authenticated;
GRANT SELECT ON public.payment_settings TO authenticated;
CREATE POLICY "Managers read payment settings" ON public.payment_settings FOR SELECT TO authenticated USING (
 EXISTS(SELECT 1 FROM public.staff_profiles s WHERE s.id=(SELECT auth.uid()) AND s.is_active AND s.role IN ('owner','admin','manager','finance'))
);

CREATE OR REPLACE FUNCTION private.prevent_receipt_mutation()
RETURNS trigger LANGUAGE plpgsql SET search_path=public,private AS $$
BEGIN
 RAISE EXCEPTION 'Issued receipts are immutable. Issue an adjustment or credit note instead.';
END; $$;
DROP TRIGGER IF EXISTS payment_receipts_immutable ON public.payment_receipts;
CREATE TRIGGER payment_receipts_immutable BEFORE UPDATE OR DELETE ON public.payment_receipts
FOR EACH ROW EXECUTE FUNCTION private.prevent_receipt_mutation();

CREATE OR REPLACE FUNCTION private.next_aryhills_receipt_number()
RETURNS text LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path=public,private AS $$
 SELECT 'ARY-'||to_char(now() AT TIME ZONE 'Africa/Lagos','YYYY')||'-'||lpad(nextval('public.aryhills_receipt_number_seq')::text,7,'0');
$$;
REVOKE ALL ON FUNCTION private.next_aryhills_receipt_number() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION private.next_aryhills_receipt_number() TO service_role;

CREATE OR REPLACE FUNCTION private.settle_aryhills_payment(
 p_payment_id uuid,p_gateway_reference text,p_gateway_transaction_id text,p_method text,p_receipt_number text,p_storage_path text
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,private AS $$
DECLARE
 v_payment public.payments%ROWTYPE; v_receipt public.payment_receipts%ROWTYPE;
 v_total numeric(14,2); v_paid numeric(14,2); v_guest_name text; v_booking_ref text;
 v_item text; v_start date; v_end date; v_balance numeric(14,2); v_due date;
BEGIN
 SELECT * INTO v_payment FROM public.payments WHERE id=p_payment_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Payment not found'; END IF;
 SELECT * INTO v_receipt FROM public.payment_receipts WHERE payment_id=p_payment_id;
 IF FOUND THEN RETURN jsonb_build_object('payment_id',p_payment_id,'receipt_number',v_receipt.receipt_number,'already_issued',true); END IF;
 IF v_payment.status='refunded' THEN RAISE EXCEPTION 'Refunded payment cannot be settled'; END IF;
 IF v_payment.reservation_id IS NOT NULL THEN
  SELECT r.total_amount,g.first_name||' '||g.last_name,r.confirmation_code,
   COALESCE(rt.name,rm.room_number,'Room to be assigned'),r.check_in,r.check_out
  INTO v_total,v_guest_name,v_booking_ref,v_item,v_start,v_end
  FROM public.reservations r JOIN public.guests g ON g.id=r.guest_id
  LEFT JOIN public.room_types rt ON rt.id=r.room_type_id
  LEFT JOIN public.rooms rm ON rm.id=r.room_id
  WHERE r.id=v_payment.reservation_id FOR UPDATE OF r;
 ELSE
  SELECT eb.quoted_amount,eb.contact_name,eb.confirmation_code,
   COALESCE(e.name,eb.notes,'Event space booking'),e.start_at::date,e.end_at::date
  INTO v_total,v_guest_name,v_booking_ref,v_item,v_start,v_end
  FROM public.event_bookings eb JOIN public.events e ON e.id=eb.event_id
  WHERE eb.id=v_payment.event_booking_id FOR UPDATE OF eb;
 END IF;
 IF v_total IS NULL OR v_total<=0 THEN RAISE EXCEPTION 'Confirmed booking has no final payable quote'; END IF;
 UPDATE public.payments SET status='paid',paid_at=COALESCE(paid_at,now()),
  provider_reference=COALESCE(provider_reference,p_gateway_reference),
  gateway_transaction_id=COALESCE(p_gateway_transaction_id,gateway_transaction_id),
  method=COALESCE(p_method,method),updated_at=now() WHERE id=p_payment_id;
 IF v_payment.reservation_id IS NOT NULL THEN
  SELECT COALESCE(sum(amount-refunded_amount),0) INTO v_paid FROM public.payments
   WHERE reservation_id=v_payment.reservation_id AND status IN ('paid','partially_paid');
  v_balance=GREATEST(v_total-v_paid,0);
  UPDATE public.reservations SET payment_status=CASE WHEN v_balance<=0 THEN 'paid'::public.payment_status ELSE 'partially_paid'::public.payment_status END WHERE id=v_payment.reservation_id;
 ELSE
  SELECT COALESCE(sum(amount-refunded_amount),0) INTO v_paid FROM public.payments
   WHERE event_booking_id=v_payment.event_booking_id AND status IN ('paid','partially_paid');
  v_balance=GREATEST(v_total-v_paid,0);
  UPDATE public.event_bookings SET payment_status=CASE WHEN v_balance<=0 THEN 'paid'::public.payment_status ELSE 'partially_paid'::public.payment_status END WHERE id=v_payment.event_booking_id;
 END IF;
 v_due=CASE WHEN v_balance>0 THEN COALESCE(v_payment.balance_due_at,v_end) ELSE NULL END;
 INSERT INTO public.payment_receipts(receipt_number,payment_id,reservation_id,event_booking_id,guest_name,booking_reference,item_description,stay_start,stay_end,amount_paid,amount_outstanding,balance_due_at,payment_method,gateway,gateway_reference,storage_path)
 VALUES(p_receipt_number,p_payment_id,v_payment.reservation_id,v_payment.event_booking_id,COALESCE(v_guest_name,'Aryhills guest'),v_booking_ref,v_item,v_start,v_end,v_payment.amount,v_balance,v_due,COALESCE(p_method,v_payment.method),COALESCE(v_payment.provider,'paystack'),COALESCE(p_gateway_reference,v_payment.provider_reference),p_storage_path)
 RETURNING * INTO v_receipt;
 RETURN jsonb_build_object('payment_id',p_payment_id,'receipt_number',v_receipt.receipt_number,'booking_reference',v_booking_ref,'guest_name',v_guest_name,'amount_paid',v_payment.amount,'amount_outstanding',v_balance,'balance_due_at',v_due,'storage_path',p_storage_path);
END; $$;
REVOKE ALL ON FUNCTION private.settle_aryhills_payment(uuid,text,text,text,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION private.settle_aryhills_payment(uuid,text,text,text,text,text) TO service_role;
INSERT INTO storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
VALUES('aryhills-receipts','aryhills-receipts',false,5242880,ARRAY['application/pdf']) ON CONFLICT(id) DO NOTHING;
