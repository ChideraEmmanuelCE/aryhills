create or replace function public.log_ari_extended_activity()
returns trigger language plpgsql security definer set search_path = public, private as $$
declare
  v_event text; v_summary text; v_entity_id text; v_details jsonb := '{}'::jsonb;
  v_old jsonb := '{}'::jsonb; v_new jsonb := '{}'::jsonb;
begin
  if tg_op <> 'INSERT' then v_old := to_jsonb(old); end if;
  if tg_op <> 'DELETE' then v_new := to_jsonb(new); end if;
  v_entity_id := coalesce(v_new->>'id',v_old->>'id');
  if tg_table_name='room_types' then
    if tg_op='INSERT' then v_event:='room_type.created'; v_summary:='A room category was added.';
    elsif v_old->>'name' is distinct from v_new->>'name' or v_old->>'base_rate' is distinct from v_new->>'base_rate' or v_old->>'is_active' is distinct from v_new->>'is_active' then v_event:='room_type.updated'; v_summary:='A room category or its published rate was updated.';
    else return new; end if;
    v_details:=jsonb_build_object('name',v_new->>'name','rate',v_new->>'base_rate','active',v_new->>'is_active','previous_rate',v_old->>'base_rate');
  elsif tg_table_name='inventory_items' then
    if tg_op='INSERT' then v_event:='inventory.item_created'; v_summary:='An inventory item was added.';
    elsif v_old->>'quantity' is distinct from v_new->>'quantity' or v_old->>'reorder_level' is distinct from v_new->>'reorder_level' then v_event:='inventory.item_updated'; v_summary:='An inventory quantity or reorder threshold changed.';
    else return new; end if;
    v_details:=jsonb_build_object('name',v_new->>'name','quantity',v_new->>'quantity','unit',v_new->>'unit','reorder_level',v_new->>'reorder_level');
  elsif tg_table_name='inventory_transactions' then
    if tg_op<>'INSERT' then return new; end if;
    v_event:='inventory.movement_recorded'; v_summary:='A stock movement was recorded.';
    v_details:=jsonb_build_object('item_id',v_new->>'item_id','quantity_change',v_new->>'quantity_change','reason',v_new->>'reason','reference',v_new->>'reference');
  elsif tg_table_name='event_bookings' then
    if tg_op='INSERT' then v_event:='event_booking.created'; v_summary:='An event booking enquiry was created.';
    elsif v_old->>'status' is distinct from v_new->>'status' then v_event:='event_booking.status_changed'; v_summary:='An event booking status changed to '||coalesce(v_new->>'status','unknown')||'.';
    else return new; end if;
    v_details:=jsonb_build_object('event_id',v_new->>'event_id','attendee_count',v_new->>'attendee_count','quoted_amount',v_new->>'quoted_amount','status',v_new->>'status');
  elsif tg_table_name='guest_reviews' then
    if tg_op='INSERT' then v_event:='guest_review.submitted'; v_summary:='A guest review was submitted for moderation.';
    elsif v_old->>'status' is distinct from v_new->>'status' then v_event:='guest_review.moderated'; v_summary:='A guest review moderation status changed.';
    else return new; end if;
    v_details:=jsonb_build_object('rating',v_new->>'rating','status',v_new->>'status','reservation_id',v_new->>'reservation_id');
  elsif tg_table_name='staff_profiles' then
    if tg_op<>'UPDATE' or (v_old->>'role' is not distinct from v_new->>'role' and v_old->>'is_active' is not distinct from v_new->>'is_active') then return new; end if;
    v_event:='staff.access_changed'; v_summary:='A staff role or access status changed.';
    v_details:=jsonb_build_object('role',v_new->>'role','is_active',v_new->>'is_active');
  elsif tg_table_name='guests' then
    if tg_op<>'INSERT' then return new; end if;
    v_event:='guest.profile_created'; v_summary:='A guest profile was created.';
    v_details:=jsonb_build_object('guest_id',v_new->>'id');
  elsif tg_table_name='guest_enquiries' then
    if tg_op='INSERT' then v_event:='guest_enquiry.created'; v_summary:='A guest enquiry was received through '||coalesce(v_new->>'source','website')||'.';
    elsif v_old->>'status' is distinct from v_new->>'status' then v_event:='guest_enquiry.status_changed'; v_summary:='A guest enquiry status changed to '||coalesce(v_new->>'status','unknown')||'.';
    else return new; end if;
    v_details:=jsonb_build_object('reference',v_new->>'reference_code','enquiry_type',v_new->>'enquiry_type','status',v_new->>'status','check_in',v_new->>'check_in','check_out',v_new->>'check_out','room_type',v_new->>'room_type','source',v_new->>'source');
  else return new;
  end if;
  insert into public.ari_activity_logs(event_type,entity_type,entity_id,summary,details,source)
  values(v_event,tg_table_name,v_entity_id,v_summary,v_details,'database_trigger');
  return new;
end;
$$;

drop trigger if exists ari_log_room_types on public.room_types;
create trigger ari_log_room_types after insert or update on public.room_types for each row execute function public.log_ari_extended_activity();
drop trigger if exists ari_log_inventory_items on public.inventory_items;
create trigger ari_log_inventory_items after insert or update on public.inventory_items for each row execute function public.log_ari_extended_activity();
drop trigger if exists ari_log_inventory_transactions on public.inventory_transactions;
create trigger ari_log_inventory_transactions after insert on public.inventory_transactions for each row execute function public.log_ari_extended_activity();
drop trigger if exists ari_log_event_bookings on public.event_bookings;
create trigger ari_log_event_bookings after insert or update on public.event_bookings for each row execute function public.log_ari_extended_activity();
drop trigger if exists ari_log_guest_reviews on public.guest_reviews;
create trigger ari_log_guest_reviews after insert or update on public.guest_reviews for each row execute function public.log_ari_extended_activity();
drop trigger if exists ari_log_staff_profiles on public.staff_profiles;
create trigger ari_log_staff_profiles after update on public.staff_profiles for each row execute function public.log_ari_extended_activity();
drop trigger if exists ari_log_guest_profiles on public.guests;
create trigger ari_log_guest_profiles after insert on public.guests for each row execute function public.log_ari_extended_activity();
drop trigger if exists ari_log_guest_enquiry_updates on public.guest_enquiries;
create trigger ari_log_guest_enquiry_updates after update on public.guest_enquiries for each row execute function public.log_ari_extended_activity();
