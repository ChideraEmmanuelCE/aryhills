-- Keep cancellation/no-show status changes and room release in one transaction.
create or replace function public.process_reservation_transition(p_reservation_id uuid, p_status reservation_status)
returns reservations
language plpgsql
set search_path to 'public', 'private'
as $function$
declare
  v_reservation public.reservations;
  v_room public.rooms;
begin
  if auth.uid() is null or not private.is_active_staff() then
    raise exception 'Active staff access is required';
  end if;

  select * into v_reservation
  from public.reservations
  where id = p_reservation_id
  for update;

  if not found then
    raise exception 'Reservation not found';
  end if;

  if p_status = 'checked_in' then
    if v_reservation.status <> 'confirmed' then
      raise exception 'Only confirmed reservations can be checked in';
    end if;
    if v_reservation.room_id is null then
      raise exception 'Assign a room before checking in';
    end if;

    select * into v_room
    from public.rooms
    where id = v_reservation.room_id
    for update;

    if not found or v_room.status not in ('available', 'reserved') then
      raise exception 'Assigned room is not ready for check-in';
    end if;

    update public.rooms
    set status = 'occupied', updated_at = now()
    where id = v_reservation.room_id;

  elsif p_status = 'checked_out' then
    if v_reservation.status <> 'checked_in' then
      raise exception 'Only checked-in reservations can be checked out';
    end if;
    if v_reservation.room_id is null then
      raise exception 'This reservation has no assigned room';
    end if;

    update public.rooms
    set status = 'cleaning', updated_at = now()
    where id = v_reservation.room_id
      and status = 'occupied';

    if not found then
      raise exception 'Room is not currently marked occupied';
    end if;

  elsif p_status in ('cancelled', 'no_show') then
    if v_reservation.status not in ('inquiry', 'pending', 'confirmed') then
      raise exception 'Only uncompleted reservations can be cancelled or marked no-show';
    end if;

    if v_reservation.room_id is not null then
      select * into v_room
      from public.rooms
      where id = v_reservation.room_id
      for update;

      if found and v_room.status = 'reserved' then
        update public.rooms room
        set status = 'available', updated_at = now()
        where room.id = v_reservation.room_id
          and not exists (
            select 1
            from public.reservations other_res
            where other_res.room_id = v_reservation.room_id
              and other_res.id <> p_reservation_id
              and other_res.status not in ('cancelled', 'no_show', 'checked_out')
          );
      end if;
    end if;

    update public.reservations
    set status = p_status, room_id = null, updated_at = now()
    where id = p_reservation_id
    returning * into v_reservation;

    return v_reservation;
  else
    raise exception 'Unsupported reservation transition';
  end if;

  update public.reservations
  set status = p_status, updated_at = now()
  where id = p_reservation_id
  returning * into v_reservation;

  return v_reservation;
end;
$function$;
