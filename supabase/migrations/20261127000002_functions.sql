-- Everything that moves money or seats runs here, inside one transaction with
-- row locks, so that the capture response and the webhook cannot race.
-- All functions are callable by the service role only (see the grants below).

create function public.mauritius_today() returns date
language sql stable set search_path = '' as
$$ select (now() at time zone 'Indian/Mauritius')::date $$;

-- Serialises everything that reads then claims seats for one item. One lock per
-- item (not per date) keeps multi-day vehicle bookings free of deadlocks.
create function public.lock_item(p_item_id uuid) returns void
language sql set search_path = '' as
$$ select pg_advisory_xact_lock(hashtextextended(p_item_id::text, 0)) $$;

-- True when every date in the range has room for p_guests.
create function public.has_capacity(
  p_item_id uuid, p_from date, p_to date, p_guests integer, p_exclude_booking uuid default null
) returns boolean
language sql stable set search_path = '' as $$
  select not exists (
    select 1
    from public.availability a
    where a.item_id = p_item_id
      and a.date between p_from and coalesce(p_to, p_from)
      and (
        a.capacity = 0
        or a.capacity - coalesce((
             select sum(b.guests)
             from public.bookings b
             where b.item_id = p_item_id
               and b.id is distinct from p_exclude_booking
               and a.date between b.date and coalesce(b.end_date, b.date)
               and (
                 b.status in ('deposit_paid', 'paid', 'completed')
                 or (b.status = 'awaiting_payment' and b.hold_expires_at > now())
               )
           ), 0) < p_guests
      )
  )
$$;

-- Creates the customer, the booking and (for instant bookings) its first payment.
create function public.create_booking(p jsonb) returns uuid
language plpgsql set search_path = '' as $$
declare
  v_item public.items%rowtype;
  v_date date := (p ->> 'date')::date;
  v_end date := nullif(p ->> 'end_date', '')::date;
  v_guests integer := (p ->> 'guests')::integer;
  v_status text := p ->> 'status';
  v_email text := lower(p -> 'contact' ->> 'email');
  v_customer uuid;
  v_booking uuid;
  v_payment jsonb := p -> 'payment';
begin
  if v_status not in ('requested', 'awaiting_payment') then
    raise exception 'INVALID_STATUS';
  end if;

  select * into v_item from public.items where id = (p ->> 'item_id')::uuid and is_published;
  if not found then
    raise exception 'ITEM_UNAVAILABLE';
  end if;
  if v_date < public.mauritius_today() or (v_end is not null and v_end < v_date) then
    raise exception 'INVALID_DATE';
  end if;
  if v_item.max_guests is not null and v_guests > v_item.max_guests then
    raise exception 'TOO_MANY_GUESTS';
  end if;

  perform public.lock_item(v_item.id);
  if not public.has_capacity(v_item.id, v_date, v_end, v_guests) then
    raise exception 'SOLD_OUT';
  end if;

  insert into public.customers (email, name, phone)
  values (v_email, p -> 'contact' ->> 'name', p -> 'contact' ->> 'phone')
  on conflict (email) do nothing;
  select id into v_customer from public.customers where email = v_email;

  insert into public.bookings (
    reference, item_id, customer_id, parent_booking_id, date, end_date, guests,
    total, deposit, status, add_ons, contact, hotel, pickup_time, notes, hold_expires_at
  ) values (
    p ->> 'reference', v_item.id, v_customer, nullif(p ->> 'parent_booking_id', '')::uuid,
    v_date, v_end, v_guests,
    (p ->> 'total')::numeric, (p ->> 'deposit')::numeric, v_status,
    coalesce(p -> 'add_ons', '[]'::jsonb), p -> 'contact',
    nullif(p ->> 'hotel', ''), nullif(p ->> 'pickup_time', ''), nullif(p ->> 'notes', ''),
    case when v_status = 'awaiting_payment' then (v_payment ->> 'expires_at')::timestamptz end
  ) returning id into v_booking;

  if v_status = 'awaiting_payment' then
    insert into public.payments (booking_id, purpose, amount, token_hash, expires_at)
    values (
      v_booking, v_payment ->> 'purpose', (v_payment ->> 'amount')::numeric,
      v_payment ->> 'token_hash', (v_payment ->> 'expires_at')::timestamptz
    );
  end if;

  return v_booking;
end $$;

-- Planner action: (optionally) price a request, then issue an emailed payment link.
create function public.issue_payment_link(
  p_booking_id uuid,
  p_purpose text,
  p_amount numeric,
  p_token_hash text,
  p_expires_at timestamptz,
  p_total numeric default null,
  p_deposit numeric default null
) returns uuid
language plpgsql set search_path = '' as $$
declare
  v_booking public.bookings%rowtype;
  v_net numeric;
  v_payment uuid;
begin
  select * into v_booking from public.bookings where id = p_booking_id;
  if not found then raise exception 'BOOKING_NOT_FOUND'; end if;
  perform public.lock_item(v_booking.item_id);
  select * into v_booking from public.bookings where id = p_booking_id for update;

  if v_booking.status in ('cancelled', 'refunded') then
    raise exception 'BOOKING_CLOSED';
  end if;
  if exists (select 1 from public.payments
             where booking_id = p_booking_id
               and (status in ('pending', 'review')
                    or (status = 'capturing' and updated_at > now() - interval '6 hours'))) then
    raise exception 'PAYMENT_IN_PROGRESS';
  end if;

  select coalesce(sum(amount - refunded_amount), 0) into v_net
  from public.payments
  where booking_id = p_booking_id and status in ('paid', 'partially_refunded', 'refunded');

  if p_total is not null then
    if v_net > 0 and p_total is distinct from v_booking.total then
      raise exception 'ALREADY_PAID_CANNOT_REPRICE';
    end if;
    v_booking.total := p_total;
    v_booking.deposit := p_deposit;
  end if;
  if v_booking.total is null then raise exception 'NO_PRICE'; end if;
  if p_amount <= 0 or p_amount > v_booking.total - v_net then
    raise exception 'AMOUNT_EXCEEDS_OUTSTANDING';
  end if;

  if v_booking.status in ('requested', 'awaiting_payment') then
    if not public.has_capacity(v_booking.item_id, v_booking.date, v_booking.end_date, v_booking.guests, v_booking.id) then
      raise exception 'SOLD_OUT';
    end if;
    update public.bookings
    set total = v_booking.total, deposit = v_booking.deposit,
        status = 'awaiting_payment', hold_expires_at = p_expires_at
    where id = p_booking_id;
  end if;

  -- Only one live link at a time, so a guest cannot pay twice.
  update public.payments set status = 'void'
  where booking_id = p_booking_id and status in ('created', 'failed', 'capturing'); -- capturing: stale only

  insert into public.payments (booking_id, purpose, amount, token_hash, expires_at)
  values (p_booking_id, p_purpose, p_amount, p_token_hash, p_expires_at)
  returning id into v_payment;
  return v_payment;
end $$;

-- Why a payment cannot be taken right now (null = it can). Caller holds locks.
-- A "capturing" payment has an unknown outcome. Only the SAME order may be
-- retried (p_resume, after 45 seconds); a new order waits 6 hours, by when the
-- webhook has long arrived, so a guest is not charged twice.
create function public.payment_blocker(
  p_payment public.payments, p_booking public.bookings, p_resume boolean default false
) returns text
language plpgsql stable set search_path = '' as $$
declare
  v_resuming boolean := p_resume and p_payment.status = 'capturing';
begin
  if p_payment.status in ('paid', 'partially_refunded', 'refunded') then return 'already_paid'; end if;
  if p_payment.status = 'void' then return 'void'; end if;
  if p_payment.status in ('pending', 'review') then return 'in_progress'; end if;
  if p_payment.status = 'capturing'
     and p_payment.updated_at > now() - (case when p_resume then interval '45 seconds' else interval '6 hours' end) then
    return 'in_progress';
  end if;
  if not v_resuming and p_payment.expires_at < now() then return 'expired'; end if;
  if p_booking.status in ('cancelled', 'refunded') then return 'cancelled'; end if;
  if p_booking.date < public.mauritius_today() and p_booking.status = 'awaiting_payment' then return 'expired'; end if;
  if p_booking.status = 'awaiting_payment'
     and not public.has_capacity(p_booking.item_id, p_booking.date, p_booking.end_date, p_booking.guests, p_booking.id) then
    return 'sold_out';
  end if;
  return null;
end $$;

-- Before creating a provider order (p_order_id null), and to attach it afterwards.
create function public.prepare_payment(
  p_payment_id uuid, p_order_id text default null, p_provider text default null
) returns text
language plpgsql set search_path = '' as $$
declare
  v_payment public.payments%rowtype;
  v_booking public.bookings%rowtype;
  v_blocker text;
begin
  select b.* into v_booking from public.bookings b
  join public.payments pay on pay.booking_id = b.id where pay.id = p_payment_id;
  if not found then return 'not_found'; end if;
  perform public.lock_item(v_booking.item_id);
  select * into v_booking from public.bookings where id = v_booking.id for update;
  select * into v_payment from public.payments where id = p_payment_id for update;

  v_blocker := public.payment_blocker(v_payment, v_booking);
  if v_blocker is not null then return v_blocker; end if;

  if p_order_id is not null then
    update public.payments
    set provider_order_id = p_order_id, provider = p_provider, status = 'created'
    where id = p_payment_id;
  end if;
  return 'ok';
end $$;

-- Claims the payment so that only one capture runs, and re-holds the seats
-- before any money moves.
create function public.begin_capture(p_payment_id uuid, p_order_id text) returns text
language plpgsql set search_path = '' as $$
declare
  v_payment public.payments%rowtype;
  v_booking public.bookings%rowtype;
  v_blocker text;
begin
  select b.* into v_booking from public.bookings b
  join public.payments pay on pay.booking_id = b.id where pay.id = p_payment_id;
  if not found then return 'not_found'; end if;
  perform public.lock_item(v_booking.item_id);
  select * into v_booking from public.bookings where id = v_booking.id for update;
  select * into v_payment from public.payments where id = p_payment_id for update;

  if v_payment.status in ('paid', 'partially_refunded', 'refunded') then return 'already_paid'; end if;
  if v_payment.provider_order_id is distinct from p_order_id then return 'mismatch'; end if;
  v_blocker := public.payment_blocker(v_payment, v_booking, true);
  if v_blocker is not null then return v_blocker; end if;

  if v_booking.status = 'awaiting_payment' then
    update public.bookings
    set hold_expires_at = greatest(coalesce(hold_expires_at, now()), now() + interval '15 minutes')
    where id = v_booking.id;
  end if;
  update public.payments set status = 'capturing' where id = p_payment_id;
  return 'ok';
end $$;

create function public.recompute_booking(p_booking_id uuid) returns text
language plpgsql set search_path = '' as $$
declare
  v_booking public.bookings%rowtype;
  v_gross numeric;
  v_refunded numeric;
  v_net numeric;
  v_status text;
begin
  select * into v_booking from public.bookings where id = p_booking_id for update;
  select coalesce(sum(amount), 0), coalesce(sum(refunded_amount), 0)
    into v_gross, v_refunded
  from public.payments
  where booking_id = p_booking_id and status in ('paid', 'partially_refunded', 'refunded');
  v_net := v_gross - v_refunded;
  v_status := v_booking.status;

  if v_gross > 0 then
    if v_net <= 0 then
      v_status := 'refunded';
    elsif v_booking.status in ('cancelled', 'completed') then
      v_status := v_booking.status;
    elsif v_net >= v_booking.total then
      v_status := 'paid';
    elsif v_refunded > 0 and v_booking.status <> 'awaiting_payment' then
      v_status := v_booking.status; -- partial refund: the planner decides
    else
      v_status := 'deposit_paid';
    end if;
  end if;

  update public.bookings
  set status = v_status,
      hold_expires_at = case when v_status = 'awaiting_payment' then hold_expires_at end,
      payment_intent_id = coalesce((
        select provider_order_id from public.payments
        where booking_id = p_booking_id and paid_at is not null
        order by paid_at desc limit 1), payment_intent_id)
  where id = p_booking_id;
  return v_status;
end $$;

-- Records a capture result. Called by the capture route AND the webhook; safe to
-- repeat. "newly_paid" is true exactly once, so emails are sent exactly once.
create function public.apply_capture(
  p_payment_id uuid,
  p_order_id text,
  p_capture_id text,
  p_status text, -- completed | pending | denied
  p_amount numeric default null,
  p_currency text default null
) returns jsonb
language plpgsql set search_path = '' as $$
declare
  v_payment public.payments%rowtype;
  v_booking public.bookings%rowtype;
  v_id uuid;
  v_newly_paid boolean := false;
begin
  select id into v_id from public.payments
  where (p_capture_id is not null and provider_capture_id = p_capture_id)
     or (p_payment_id is not null and id = p_payment_id)
     or (p_order_id is not null and provider_order_id = p_order_id)
  order by (provider_capture_id is not distinct from p_capture_id) desc,
           (id is not distinct from p_payment_id) desc
  limit 1;
  if v_id is null then return jsonb_build_object('found', false); end if;

  select b.* into v_booking from public.bookings b
  join public.payments pay on pay.booking_id = b.id where pay.id = v_id;
  perform public.lock_item(v_booking.item_id);
  select * into v_booking from public.bookings where id = v_booking.id for update;
  select * into v_payment from public.payments where id = v_id for update;

  if p_status = 'completed' then
    if v_payment.status in ('paid', 'partially_refunded', 'refunded') then
      if v_payment.provider_capture_id is distinct from p_capture_id then
        -- A second capture for one payment: leave a trace for the planner to refund.
        insert into public.payment_events (id, type, payment_id, amount)
        values ('duplicate:' || p_capture_id, 'duplicate_capture', v_id, p_amount)
        on conflict (id) do nothing;
      end if;
    elsif p_amount is distinct from v_payment.amount or p_currency is distinct from v_payment.currency then
      update public.payments set status = 'review', provider_capture_id = p_capture_id where id = v_id;
    else
      update public.payments
      set status = 'paid', paid_at = now(), provider_capture_id = p_capture_id,
          provider_order_id = coalesce(p_order_id, provider_order_id)
      where id = v_id;
      v_newly_paid := true;
    end if;
  elsif p_status = 'pending' then
    if v_payment.status in ('created', 'capturing', 'failed') then
      update public.payments set status = 'pending', provider_capture_id = p_capture_id where id = v_id;
    end if;
  elsif p_status = 'denied' then
    -- Ignore a late denial of an older attempt.
    if v_payment.status not in ('paid', 'partially_refunded', 'refunded', 'void')
       and (v_payment.provider_capture_id is not distinct from p_capture_id
            or v_payment.provider_order_id is not distinct from p_order_id) then
      update public.payments set status = 'failed', provider_capture_id = null where id = v_id;
    end if;
  else
    raise exception 'INVALID_STATUS';
  end if;

  if v_newly_paid then perform public.recompute_booking(v_booking.id); end if;

  return jsonb_build_object(
    'found', true,
    'newly_paid', v_newly_paid,
    'payment_id', v_id,
    'booking_id', v_booking.id,
    'payment_status', (select status from public.payments where id = v_id),
    'booking_status', (select status from public.bookings where id = v_booking.id)
  );
end $$;

create function public.apply_refund(
  p_payment_id uuid, p_capture_id text, p_refund_id text, p_amount numeric
) returns jsonb
language plpgsql set search_path = '' as $$
declare
  v_payment public.payments%rowtype;
  v_booking public.bookings%rowtype;
  v_id uuid;
  v_rows integer;
begin
  select id into v_id from public.payments
  where provider_capture_id = p_capture_id
     or (provider_capture_id is null and p_payment_id is not null and id = p_payment_id)
  limit 1;
  if v_id is null then return jsonb_build_object('found', false); end if;

  select b.* into v_booking from public.bookings b
  join public.payments pay on pay.booking_id = b.id where pay.id = v_id;
  perform public.lock_item(v_booking.item_id);
  select * into v_booking from public.bookings where id = v_booking.id for update;
  select * into v_payment from public.payments where id = v_id for update;

  -- Refund before we recorded the capture: ask the provider to send it again.
  if v_payment.status not in ('paid', 'partially_refunded', 'refunded', 'review') then
    return jsonb_build_object('found', true, 'applied', false, 'retry', true);
  end if;

  insert into public.payment_events (id, type, payment_id, amount)
  values ('refund:' || p_refund_id, 'refund', v_id, p_amount)
  on conflict (id) do nothing;
  get diagnostics v_rows = row_count;

  if v_rows = 1 then
    update public.payments
    set refunded_amount = least(amount, refunded_amount + p_amount),
        status = case when refunded_amount + p_amount >= amount then 'refunded' else 'partially_refunded' end
    where id = v_id;
    perform public.recompute_booking(v_booking.id);
  end if;

  return jsonb_build_object(
    'found', true, 'applied', v_rows = 1, 'payment_id', v_id, 'booking_id', v_booking.id,
    'booking_status', (select status from public.bookings where id = v_booking.id)
  );
end $$;

create function public.set_booking_status(p_booking_id uuid, p_status text) returns void
language plpgsql set search_path = '' as $$
declare
  v_item uuid;
begin
  select item_id into v_item from public.bookings where id = p_booking_id;
  if not found then raise exception 'BOOKING_NOT_FOUND'; end if;
  perform public.lock_item(v_item);
  update public.bookings
  set status = p_status,
      hold_expires_at = case when p_status = 'awaiting_payment' then now() + interval '7 days' end
  where id = p_booking_id;
  if p_status in ('cancelled', 'refunded') then
    update public.payments set status = 'void'
    where booking_id = p_booking_id and status in ('created', 'failed');
  end if;
end $$;

-- Simple fixed-window limiter for public forms.
create function public.hit_rate_limit(p_key text, p_max integer, p_window_seconds integer) returns boolean
language plpgsql set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended('rate:' || p_key, 0));
  delete from public.rate_limits
  where key = p_key and created_at < now() - make_interval(secs => p_window_seconds);
  if (select count(*) from public.rate_limits where key = p_key) >= p_max then
    return false;
  end if;
  insert into public.rate_limits (key) values (p_key);
  return true;
end $$;
