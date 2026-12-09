create or replace function public.log_ari_hotel_activity()
returns trigger
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_event text;
  v_entity_id text;
  v_summary text;
  v_details jsonb := '{}'::jsonb;
  v_old jsonb := '{}'::jsonb;
  v_new jsonb := '{}'::jsonb;
begin
  if tg_op <> 'INSERT' then v_old := to_jsonb(old); end if;
  if tg_op <> 'DELETE' then v_new := to_jsonb(new); end if;
  v_entity_id := coalesce(v_new->>'id', v_old->>'id');
  if tg_table_name = 'reservations' then
    if tg_op = 'INSERT' then v_event := 'reservation.created'; v_summary := 'A reservation record was created.';
    elsif v_old->>'status' is distinct from v_new->>'status' then v_event := 'reservation.status_changed'; v_summary := 'Reservation status changed to ' || coalesce(v_new->>'status','unknown') || '.';
    elsif v_old->>'room_id' is distinct from v_new->>'room_id' then v_event := 'reservation.room_changed'; v_summary := 'A reservation room assignment changed.';
    elsif v_old->>'payment_status' is distinct from v_new->>'payment_status' then v_event := 'reservation.payment_status_changed'; v_summary := 'Reservation payment status changed to ' || coalesce(v_new->>'payment_status','unknown') || '.';
    else return new; end if;
    v_details := jsonb_build_object('reference',v_new->>'confirmation_code','status',v_new->>'status','previous_status',v_old->>'status','check_in',v_new->>'check_in','check_out',v_new->>'check_out','room_id',v_new->>'room_id','room_type_id',v_new->>'room_type_id','payment_status',v_new->>'payment_status');
  elsif tg_table_name = 'rooms' then
    if tg_op = 'INSERT' then v_event := 'room.created'; v_summary := 'A physical room was added to inventory.';
    elsif v_old->>'status' is distinct from v_new->>'status' then v_event := 'room.status_changed'; v_summary := 'Room ' || coalesce(v_new->>'room_number','') || ' is now ' || coalesce(v_new->>'status','unknown') || '.';
    else return new; end if;
    v_details := jsonb_build_object('room_number',v_new->>'room_number','status',v_new->>'status','previous_status',v_old->>'status','room_type_id',v_new->>'room_type_id');
  elsif tg_table_name = 'housekeeping_tasks' then
    if tg_op = 'INSERT' then v_event := 'housekeeping.created'; v_summary := 'A housekeeping task was created.';
    elsif v_old->>'status' is distinct from v_new->>'status' then v_event := 'housekeeping.status_changed'; v_summary := 'A housekeeping task is now ' || coalesce(v_new->>'status','unknown') || '.';
    else return new; end if;
    v_details := jsonb_build_object('room_id',v_new->>'room_id','task_type',v_new->>'task_type','status',v_new->>'status','previous_status',v_old->>'status','priority',v_new->>'priority');
  elsif tg_table_name = 'maintenance_tickets' then
    if tg_op = 'INSERT' then v_event := 'maintenance.created'; v_summary := 'A maintenance ticket was created.';
    elsif v_old->>'status' is distinct from v_new->>'status' then v_event := 'maintenance.status_changed'; v_summary := 'A maintenance ticket is now ' || coalesce(v_new->>'status','unknown') || '.';
    else return new; end if;
    v_details := jsonb_build_object('room_id',v_new->>'room_id','category',v_new->>'category','status',v_new->>'status','previous_status',v_old->>'status','priority',v_new->>'priority');
  elsif tg_table_name = 'payments' then
    if tg_op = 'INSERT' then v_event := 'payment.recorded'; v_summary := 'A payment record was added.';
    elsif v_old->>'status' is distinct from v_new->>'status' then v_event := 'payment.status_changed'; v_summary := 'A payment status changed to ' || coalesce(v_new->>'status','unknown') || '.';
    else return new; end if;
    v_details := jsonb_build_object('reservation_id',v_new->>'reservation_id','amount',v_new->>'amount','currency',v_new->>'currency','method',v_new->>'method','status',v_new->>'status');
  elsif tg_table_name = 'guest_enquiries' then
    if tg_op <> 'INSERT' then return new; end if;
    v_event := 'guest_enquiry.created'; v_summary := 'A guest enquiry was received through ' || coalesce(v_new->>'source','website') || '.';
    v_details := jsonb_build_object('reference',v_new->>'reference_code','enquiry_type',v_new->>'enquiry_type','status',v_new->>'status','check_in',v_new->>'check_in','check_out',v_new->>'check_out','room_type',v_new->>'room_type');
  elsif tg_table_name = 'events' then
    if tg_op = 'INSERT' then v_event := 'event.created'; v_summary := 'A hotel event was added to the calendar.';
    elsif v_old->>'status' is distinct from v_new->>'status' then v_event := 'event.status_changed'; v_summary := 'A hotel event status changed.';
    else return new; end if;
    v_details := jsonb_build_object('name',v_new->>'name','venue',v_new->>'venue','start_at',v_new->>'start_at','end_at',v_new->>'end_at','status',v_new->>'status');
  else return new;
  end if;
  insert into public.ari_activity_logs(event_type,entity_type,entity_id,summary,details,source)
  values(v_event,tg_table_name,v_entity_id,v_summary,v_details,'database_trigger');
  return new;
end;
$$;
