create or replace view public.ari_stay_timers as
select
  r.id,
  r.confirmation_code,
  r.room_id,
  r.room_type_id,
  r.check_in,
  r.check_out,
  r.status,
  ((r.check_out::timestamp + interval '12 hours') at time zone 'Africa/Lagos') as checkout_due_at,
  case
    when r.status='checked_in' and now() >= ((r.check_out::timestamp + interval '12 hours') at time zone 'Africa/Lagos') then 'overdue'
    when r.status='checked_in' then 'in_house'
    when r.status in ('pending','confirmed') then 'upcoming'
    else 'inactive'
  end as timer_state
from public.reservations r
where r.status in ('pending','confirmed','checked_in');
revoke all on public.ari_stay_timers from anon, authenticated;
grant select on public.ari_stay_timers to service_role;
comment on view public.ari_stay_timers is 'Ari-only operational timer derived from each reservation checkout date and the published 12:00 PM Africa/Lagos checkout time. It never checks guests out or releases rooms automatically.';
