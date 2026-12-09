CREATE SEQUENCE IF NOT EXISTS public.aryhills_credit_note_seq START 1;
CREATE TABLE IF NOT EXISTS public.payment_receipt_adjustments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  adjustment_number text NOT NULL UNIQUE,
  receipt_id uuid NOT NULL REFERENCES public.payment_receipts(id),
  payment_id uuid NOT NULL REFERENCES public.payments(id),
  adjustment_type text NOT NULL CHECK (adjustment_type IN ('refund','credit','correction')),
  amount numeric(14,2) NOT NULL CHECK (amount > 0),
  reason text NOT NULL,
  issued_at timestamptz NOT NULL DEFAULT now(),
  issued_by uuid REFERENCES public.staff_profiles(id),
  details jsonb NOT NULL DEFAULT '{}'::jsonb
);
ALTER TABLE public.payment_receipt_adjustments ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.payment_receipt_adjustments FROM anon, authenticated;
CREATE OR REPLACE FUNCTION private.prevent_receipt_adjustment_mutation()
RETURNS trigger LANGUAGE plpgsql SET search_path=public,private AS $$
BEGIN
  RAISE EXCEPTION 'Issued receipt adjustments are immutable.';
END; $$;
CREATE TRIGGER payment_receipt_adjustments_immutable
BEFORE UPDATE OR DELETE ON public.payment_receipt_adjustments
FOR EACH ROW EXECUTE FUNCTION private.prevent_receipt_adjustment_mutation();
