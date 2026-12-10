-- A request to book now takes the 30% deposit up front. A planner then confirms the date,
-- or declines it, in which case the deposit is refunded. "confirmation" tracks that step.

alter table public.bookings
  add column confirmation text not null default 'confirmed'
    check (confirmation in ('pending', 'confirmed', 'declined'));

-- Same as before, plus the confirmation step.
create or replace function public.create_order(p jsonb) returns uuid
language plpgsql set search_path = '' as $$
declare
  v_booking uuid := public.create_booking_with_guest(p);
begin
  update public.bookings
  set lines = coalesce(p -> 'lines', '[]'::jsonb),
      transport = nullif(p -> 'transport', 'null'::jsonb),
      airport = nullif(p -> 'airport', 'null'::jsonb),
      confirmation = coalesce(nullif(p ->> 'confirmation', ''), 'confirmed')
  where id = v_booking;
  return v_booking;
end $$;

-- A planner's decision on a request whose deposit has been paid.
create function public.decide_booking(p_booking_id uuid, p_decision text) returns void
language plpgsql set search_path = '' as $$
declare
  v_booking public.bookings%rowtype;
begin
  if p_decision not in ('confirmed', 'declined') then raise exception 'BAD_DECISION'; end if;
  select * into v_booking from public.bookings where id = p_booking_id for update;
  if not found then raise exception 'BOOKING_NOT_FOUND'; end if;
  if v_booking.confirmation <> 'pending' then raise exception 'NOT_PENDING'; end if;
  if p_decision = 'confirmed' and v_booking.status not in ('deposit_paid', 'paid') then
    raise exception 'DEPOSIT_NOT_PAID';
  end if;
  update public.bookings set confirmation = p_decision where id = p_booking_id;
  if p_decision = 'declined' then
    perform public.set_booking_status(p_booking_id, 'cancelled');
  end if;
end $$;

revoke execute on function public.decide_booking(uuid, text) from public, anon, authenticated;
grant execute on function public.decide_booking(uuid, text) to service_role;
