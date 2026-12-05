alter table public.room_types alter column max_occupancy drop not null;
comment on column public.room_types.max_occupancy is 'Maximum guest count when confirmed by hotel management; NULL means occupancy has not yet been verified.';
