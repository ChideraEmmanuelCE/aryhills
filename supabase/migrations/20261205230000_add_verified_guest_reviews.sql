create table if not exists public.guest_reviews (
 id uuid primary key default gen_random_uuid(),
 reservation_id uuid not null unique references public.reservations(id) on delete cascade,
 display_name text not null default 'Aryhills guest',
 rating smallint not null check (rating between 1 and 5),
 review text not null check (char_length(review) between 12 and 1200),
 status text not null default 'pending' check (status in ('pending','published','rejected')),
 created_at timestamptz not null default now(),
 moderated_at timestamptz,
 moderated_by uuid references public.staff_profiles(id)
);
alter table public.guest_reviews enable row level security;
revoke all on public.guest_reviews from anon;
grant select, update on public.guest_reviews to authenticated;
create policy "Active staff can read guest reviews"
on public.guest_reviews for select to authenticated
using (exists (select 1 from public.staff_profiles s where s.id=(select auth.uid()) and s.is_active=true));
create policy "Managers can moderate guest reviews"
on public.guest_reviews for update to authenticated
using (exists (select 1 from public.staff_profiles s where s.id=(select auth.uid()) and s.is_active=true and s.role in ('owner','admin','manager')))
with check (exists (select 1 from public.staff_profiles s where s.id=(select auth.uid()) and s.is_active=true and s.role in ('owner','admin','manager')));
