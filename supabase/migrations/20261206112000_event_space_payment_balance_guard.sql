-- Extend the existing payment-balance guard to both room reservations and event-space bookings.
CREATE OR REPLACE FUNCTION private.enforce_reservation_payment_balance()
RETURNS trigger LANGUAGE plpgsql SET search_path = public, private AS $$
DECLARE
  v_total numeric;
  v_booking_status public.reservation_status;
  v_received numeric;
BEGIN
  IF TG_OP='UPDATE' AND (
    NEW.reservation_id IS DISTINCT FROM OLD.reservation_id OR
    NEW.event_booking_id IS DISTINCT FROM OLD.event_booking_id
  ) THEN
    RAISE EXCEPTION 'A payment cannot be reassigned to another booking' USING ERRCODE='23514';
  END IF;
  IF NEW.currency <> 'NGN' THEN
    RAISE EXCEPTION 'Aryhills payments must use NGN' USING ERRCODE='23514';
  END IF;
  IF NEW.status NOT IN ('paid','partially_paid') THEN RETURN NEW; END IF;

  IF NEW.reservation_id IS NOT NULL THEN
    SELECT total_amount,status INTO v_total,v_booking_status
    FROM public.reservations WHERE id=NEW.reservation_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Reservation not found' USING ERRCODE='23503'; END IF;
    IF v_booking_status IN ('cancelled','no_show') THEN
      RAISE EXCEPTION 'Payment cannot be recorded against a cancelled reservation' USING ERRCODE='23514';
    END IF;
    SELECT COALESCE(sum(amount - COALESCE(refunded_amount,0)),0) INTO v_received FROM public.payments
      WHERE reservation_id=NEW.reservation_id AND currency='NGN'
      AND status IN ('paid','partially_paid') AND (TG_OP<>'UPDATE' OR id IS DISTINCT FROM NEW.id);
  ELSE
    SELECT quoted_amount,status INTO v_total,v_booking_status
    FROM public.event_bookings WHERE id=NEW.event_booking_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Event booking not found' USING ERRCODE='23503'; END IF;
    IF v_booking_status IN ('cancelled','no_show') THEN
      RAISE EXCEPTION 'Payment cannot be recorded against a cancelled event booking' USING ERRCODE='23514';
    END IF;
    SELECT COALESCE(sum(amount - COALESCE(refunded_amount,0)),0) INTO v_received FROM public.payments
      WHERE event_booking_id=NEW.event_booking_id AND currency='NGN'
      AND status IN ('paid','partially_paid') AND (TG_OP<>'UPDATE' OR id IS DISTINCT FROM NEW.id);
  END IF;
  IF v_total IS NULL OR v_received+NEW.amount>v_total THEN
    RAISE EXCEPTION 'Payment exceeds the remaining confirmed booking balance' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS enforce_reservation_payment_balance ON public.payments;
CREATE TRIGGER enforce_reservation_payment_balance
BEFORE INSERT OR UPDATE OF reservation_id,event_booking_id,amount,currency,status
ON public.payments FOR EACH ROW
EXECUTE FUNCTION private.enforce_reservation_payment_balance();
