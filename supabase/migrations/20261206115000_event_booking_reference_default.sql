-- Defaults for event booking references created after payment rollout.
ALTER TABLE public.event_bookings
  ALTER COLUMN confirmation_code
  SET DEFAULT upper(substr(encode(extensions.gen_random_bytes(8), 'hex'), 1, 10));
