CREATE OR REPLACE FUNCTION private.enforce_reservation_payment_balance()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public', 'private'
AS $function$
DECLARE
  v_total numeric;
  v_reservation_status public.reservation_status;
  v_already_received numeric;
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.reservation_id IS DISTINCT FROM OLD.reservation_id THEN
    RAISE EXCEPTION 'A payment cannot be reassigned to another reservation'
      USING ERRCODE = '23514';
  END IF;

  IF NEW.currency <> 'NGN' THEN
    RAISE EXCEPTION 'Reservation payments must use NGN until reservation currency is supported'
      USING ERRCODE = '23514';
  END IF;

  IF NEW.status NOT IN ('paid', 'partially_paid') THEN
    RETURN NEW;
  END IF;

  SELECT total_amount, status
    INTO v_total, v_reservation_status
  FROM public.reservations
  WHERE id = NEW.reservation_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Reservation not found for this payment'
      USING ERRCODE = '23503';
  END IF;

  IF v_reservation_status IN ('cancelled', 'no_show') THEN
    RAISE EXCEPTION 'Payments cannot be recorded against cancelled or no-show reservations'
      USING ERRCODE = '23514';
  END IF;

  SELECT COALESCE(SUM(amount), 0)
    INTO v_already_received
  FROM public.payments
  WHERE reservation_id = NEW.reservation_id
    AND currency = 'NGN'
    AND status IN ('paid', 'partially_paid')
    AND (TG_OP <> 'UPDATE' OR id IS DISTINCT FROM NEW.id);

  IF v_already_received + NEW.amount > v_total THEN
    RAISE EXCEPTION 'Payment exceeds the remaining reservation balance'
      USING ERRCODE = '23514';
  END IF;

  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS enforce_reservation_payment_balance ON public.payments;

CREATE TRIGGER enforce_reservation_payment_balance
BEFORE INSERT OR UPDATE OF reservation_id, amount, currency, status
ON public.payments
FOR EACH ROW
EXECUTE FUNCTION private.enforce_reservation_payment_balance();
