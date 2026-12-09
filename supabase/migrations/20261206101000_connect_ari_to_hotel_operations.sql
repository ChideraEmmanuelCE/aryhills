create table if not exists public.ari_activity_logs (
  id bigint generated always as identity primary key,
  event_type text not null,
  entity_type text,
  entity_id text,
  summary text not null,
  details jsonb not null default '{}'::jsonb,
  source text not null default 'system',
  created_at timestamptz not null default now()
);
create index if not exists ari_activity_logs_created_at_idx on public.ari_activity_logs (created_at desc);
create index if not exists ari_activity_logs_entity_idx on public.ari_activity_logs (entity_type, entity_id, created_at desc);
alter table public.ari_activity_logs enable row level security;
drop policy if exists "Active staff can read Ari activity" on public.ari_activity_logs;
create policy "Active staff can read Ari activity" on public.ari_activity_logs for select to authenticated using (private.is_active_staff());
revoke all on public.ari_activity_logs from anon, authenticated;
grant select on public.ari_activity_logs to authenticated;
grant usage, select on sequence public.ari_activity_logs_id_seq to authenticated;

create or replace function public.log_ari_hotel_activity()
returns trigger language plpgsql security definer set search_path = public, private as $$
declare
  v_event text; v_entity_id text; v_summary text;
  v_details jsonb := '{}'::jsonb; v_old jsonb := '{}'::jsonb; v_new jsonb := '{}'::jsonb;
begin
  if tg_op <> 'INSERT' then v_old := to_jsonb(old); end if;
  if tg_op <> 'DELETE' then v_new := to_jsonb(new); end if;
  v_entity_id := coalesce(v_new->>'id', v_old->>'id');
  if tg_table_name = 'reservations' then
    if tg_op = 'INSERT' then v_event := 'reservation.created'; v_summary := 'A reservation record was created.';
    elsif v_old->>'status' is distinct from v_new->>'status' then v_event := 'reservation.status_changed'; v_summary := 'Reservation status changed to ' || coalesce(v_new->>'status','unknown') || '.';
    elsif v_old->>'room_id' is distinct from v_new->>'room_id' then v_event := 'reservation.room_changed'; v_summary := 'A reservation room assignment changed.';
    elsif v_old->>'payment_status' is distinct from v_new->>'payment_status' then v_event := 'reservation.payment_status_changed'; v_summary := 'Reservation payment status changed to ' || coalesce(v_new->>'payment_status','unknown') || '.';
    else return coalesce(new,old); end if;
    v_details := jsonb_build_object('reference',v_new->>'confirmation_code','status',v_new->>'status','previous_status',v_old->>'status','check_in',v_new->>'check_in','check_out',v_new->>'check_out','room_id',v_new->>'room_id','room_type_id',v_new->>'room_type_id','payment_status',v_new->>'payment_status');
  elsif tg_table_name = 'rooms' then
    if tg_op = 'INSERT' then v_event := 'room.created'; v_summary := 'A physical room was added to inventory.';
    elsif v_old->>'status' is distinct from v_new->>'status' then v_event := 'room.status_changed'; v_summary := 'Room ' || coalesce(v_new->>'room_number','') || ' is now ' || coalesce(v_new->>'status','unknown') || '.';
    else return coalesce(new,old); end if;
    v_details := jsonb_build_object('room_number',v_new->>'room_number','status',v_new->>'status','previous_status',v_old->>'status','room_type_id',v_new->>'room_type_id');
  elsif tg_table_name = 'housekeeping_tasks' then
    if tg_op = 'INSERT' then v_event := 'housekeeping.created'; v_summary := 'A housekeeping task was created.';
    elsif v_old->>'status' is distinct from v_new->>'status' then v_event := 'housekeeping.status_changed'; v_summary := 'A housekeeping task is now ' || coalesce(v_new->>'status','unknown') || '.';
    else return coalesce(new,old); end if;
    v_details := jsonb_build_object('room_id',v_new->>'room_id','task_type',v_new->>'task_type','status',v_new->>'status','previous_status',v_old->>'status','priority',v_new->>'priority');
  elsif tg_table_name = 'maintenance_tickets' then
    if tg_op = 'INSERT' then v_event := 'maintenance.created'; v_summary := 'A maintenance ticket was created.';
    elsif v_old->>'status' is distinct from v_new->>'status' then v_event := 'maintenance.status_changed'; v_summary := 'A maintenance ticket is now ' || coalesce(v_new->>'status','unknown') || '.';
    else return coalesce(new,old); end if;
    v_details := jsonb_build_object('room_id',v_new->>'room_id','category',v_new->>'category','status',v_new->>'status','previous_status',v_old->>'status','priority',v_new->>'priority');
  elsif tg_table_name = 'payments' then
    if tg_op = 'INSERT' then v_event := 'payment.recorded'; v_summary := 'A payment record was added.';
    elsif v_old->>'status' is distinct from v_new->>'status' then v_event := 'payment.status_changed'; v_summary := 'A payment status changed to ' || coalesce(v_new->>'status','unknown') || '.';
    else return coalesce(new,old); end if;
    v_details := jsonb_build_object('reservation_id',v_new->>'reservation_id','amount',v_new->>'amount','currency',v_new->>'currency','method',v_new->>'method','status',v_new->>'status');
  elsif tg_table_name = 'guest_enquiries' then
    if tg_op <> 'INSERT' then return coalesce(new,old); end if;
    v_event := 'guest_enquiry.created'; v_summary := 'A guest enquiry was received through ' || coalesce(v_new->>'source','website') || '.';
    v_details := jsonb_build_object('reference',v_new->>'reference_code','enquiry_type',v_new->>'enquiry_type','status',v_new->>'status','check_in',v_new->>'check_in','check_out',v_new->>'check_out','room_type',v_new->>'room_type');
  elsif tg_table_name = 'events' then
    if tg_op = 'INSERT' then v_event := 'event.created'; v_summary := 'A hotel event was added to the calendar.';
    elsif v_old->>'status' is distinct from v_new->>'status' then v_event := 'event.status_changed'; v_summary := 'A hotel event status changed.';
    else return coalesce(new,old); end if;
    v_details := jsonb_build_object('name',v_new->>'name','venue',v_new->>'venue','start_at',v_new->>'start_at','end_at',v_new->>'end_at','status',v_new->>'status');
  else return coalesce(new,old);
  end if;
  insert into public.ari_activity_logs(event_type,entity_type,entity_id,summary,details,source)
  values(v_event,tg_table_name,v_entity_id,v_summary,v_details,'database_trigger');
  return coalesce(new,old);
end;
$$;

drop trigger if exists ari_log_reservations on public.reservations;
create trigger ari_log_reservations after insert or update on public.reservations for each row execute function public.log_ari_hotel_activity();
drop trigger if exists ari_log_rooms on public.rooms;
create trigger ari_log_rooms after insert or update on public.rooms for each row execute function public.log_ari_hotel_activity();
drop trigger if exists ari_log_housekeeping on public.housekeeping_tasks;
create trigger ari_log_housekeeping after insert or update on public.housekeeping_tasks for each row execute function public.log_ari_hotel_activity();
drop trigger if exists ari_log_maintenance on public.maintenance_tickets;
create trigger ari_log_maintenance after insert or update on public.maintenance_tickets for each row execute function public.log_ari_hotel_activity();
drop trigger if exists ari_log_payments on public.payments;
create trigger ari_log_payments after insert or update on public.payments for each row execute function public.log_ari_hotel_activity();
drop trigger if exists ari_log_guest_enquiries on public.guest_enquiries;
create trigger ari_log_guest_enquiries after insert on public.guest_enquiries for each row execute function public.log_ari_hotel_activity();
drop trigger if exists ari_log_events on public.events;
create trigger ari_log_events after insert or update on public.events for each row execute function public.log_ari_hotel_activity();

create or replace function public.create_checkout_turnover_task()
returns trigger language plpgsql security definer set search_path = public, private as $$
begin
  if new.status = 'checked_out' and old.status is distinct from new.status and new.room_id is not null then
    insert into public.housekeeping_tasks(room_id,task_type,status,priority,due_at,notes)
    values(new.room_id,'turnover','open','high',now(),'Automatically created after reservation ' || new.confirmation_code || ' checked out.');
  end if;
  return new;
end;
$$;
drop trigger if exists reservation_checkout_turnover_task on public.reservations;
create trigger reservation_checkout_turnover_task after update of status on public.reservations for each row execute function public.create_checkout_turnover_task();

create or replace function public.release_room_after_housekeeping()
returns trigger language plpgsql security definer set search_path = public, private as $$
declare v_room_status public.room_status; v_has_active_reservation boolean;
begin
  if new.status = 'completed' and old.status is distinct from new.status and new.room_id is not null then
    select status into v_room_status from public.rooms where id = new.room_id for update;
    if not found or v_room_status <> 'cleaning' then return new; end if;
    if exists(select 1 from public.housekeeping_tasks t where t.room_id = new.room_id and t.id <> new.id and t.status <> 'completed') then return new; end if;
    if exists(select 1 from public.maintenance_tickets m where m.room_id = new.room_id and m.status <> 'completed') then return new; end if;
    select exists(select 1 from public.reservations r where r.room_id = new.room_id and r.status in ('pending','confirmed','checked_in')) into v_has_active_reservation;
    update public.rooms set status = case when v_has_active_reservation then 'reserved'::public.room_status else 'available'::public.room_status end, updated_at = now()
    where id = new.room_id and status = 'cleaning';
  end if;
  return new;
end;
$$;
drop trigger if exists housekeeping_release_room on public.housekeeping_tasks;
create trigger housekeeping_release_room after update of status on public.housekeeping_tasks for each row execute function public.release_room_after_housekeeping();

create or replace view public.ari_room_operations as
select rt.id as room_type_id,rt.name as room_type,rt.base_rate,
  count(r.id)::integer as physical_rooms,
  count(r.id) filter (where r.status='available')::integer as available_now,
  count(r.id) filter (where r.status='reserved')::integer as reserved,
  count(r.id) filter (where r.status='occupied')::integer as occupied,
  count(r.id) filter (where r.status='cleaning')::integer as cleaning,
  count(r.id) filter (where r.status='maintenance')::integer as maintenance,
  count(r.id) filter (where r.status='out_of_service')::integer as out_of_service
from public.room_types rt left join public.rooms r on r.room_type_id=rt.id
where rt.is_active=true group by rt.id,rt.name,rt.base_rate;
revoke all on public.ari_room_operations from anon, authenticated;
grant select on public.ari_room_operations to service_role;
comment on table public.ari_activity_logs is 'Privacy-minimised operational activity feed for Ari Assist and authorised hotel staff. Does not store guest message transcripts or payment credentials.';
