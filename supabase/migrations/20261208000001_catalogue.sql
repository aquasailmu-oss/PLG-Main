-- The real activity catalogue: sub-categories, "coming soon", values still to be
-- confirmed (TBC), and the cruise + water-thrill package.
--
-- TBC convention: NULL (or an empty list) means "not supplied yet". The site and
-- the admin show it as "TBC". Never fill one in with a guess.

-- Sub-categories and the live / coming soon state -----------------------------

alter table public.categories
  add column parent_id uuid references public.categories (id),
  add column status text not null default 'live' check (status in ('live', 'coming_soon'));

alter table public.categories drop constraint categories_kind_check;
alter table public.categories add constraint categories_kind_check
  check (kind in ('collection', 'subcategory', 'moment', 'stays', 'transport', 'services'));
alter table public.categories add constraint subcategory_has_parent
  check ((kind = 'subcategory') = (parent_id is not null));

update public.categories set status = 'coming_soon' where slug = 'sky';

-- Sky sub-category names are those of the build plan (17.1).
insert into public.categories (slug, name, kind, parent_id, status, sort_order)
select s.slug, s.name, 'subcategory', c.id, c.status, s.sort_order
from (values
  ('cruises-charters', 'Cruises & Charters', 'ocean', 1),
  ('thrills-on-the-water', 'Thrills on the Water', 'ocean', 2),
  ('beneath-the-surface', 'Beneath the Surface', 'ocean', 3),
  ('private-journeys', 'Private Journeys', 'island', 1),
  ('nature-adventure', 'Nature & Adventure', 'island', 2),
  ('taste-of-mauritius', 'Taste of Mauritius', 'island', 3),
  ('helicopter', 'Helicopter', 'sky', 1),
  ('adrenaline', 'Adrenaline', 'sky', 2),
  ('also-from-the-air', 'Also from the air', 'sky', 3)
) as s (slug, name, parent, sort_order)
join public.categories c on c.slug = s.parent;

-- Items -------------------------------------------------------------------------

alter table public.items
  add column subcategory_id uuid references public.categories (id),
  add column status text not null default 'live' check (status in ('live', 'coming_soon')),
  alter column price_unit drop not null,
  alter column price_unit drop default,
  -- request_only is the booking mode: true = request to book, false = instant
  -- book, NULL = TBC (treated as request to book).
  alter column request_only drop not null,
  alter column request_only drop default;

create or replace function public.check_item_class() returns trigger
language plpgsql set search_path = '' as $$
declare
  category_kind text;
begin
  select kind into category_kind from public.categories where id = new.category_id;
  if category_kind is distinct from (case new.type
      when 'activity' then 'collection'
      when 'stay' then 'stays'
      when 'vehicle' then 'transport'
      else 'services' end) then
    raise exception 'A % cannot be classified under a % category', new.type, category_kind;
  end if;
  if new.subcategory_id is not null and not exists (
      select 1 from public.categories
      where id = new.subcategory_id and parent_id = new.category_id) then
    raise exception 'The sub-category cannot be classified under that collection';
  end if;
  return new;
end $$;

drop trigger items_class on public.items;
create trigger items_class before insert or update of type, category_id, subcategory_id on public.items
  for each row execute function public.check_item_class();

-- Add-ons: price and unit can be TBC, and one can be listed under a sub-category
-- (the street food experience under Taste of Mauritius).
alter table public.add_ons
  alter column price drop not null,
  alter column price_unit drop not null,
  alter column price_unit drop default,
  add column subcategory_id uuid references public.categories (id);

-- The package: one row, one place for the discount --------------------------------

create table public.package_rules (
  id boolean primary key default true check (id),
  host_subcategory_id uuid not null references public.categories (id),
  addon_subcategory_id uuid not null references public.categories (id),
  discount_type text check (discount_type in ('percent', 'fixed')), -- NULL = TBC
  discount_value numeric(10, 2) check (discount_value > 0),
  check ((discount_type is null) = (discount_value is null)),
  check (discount_type is distinct from 'percent' or discount_value < 100)
);

insert into public.package_rules (host_subcategory_id, addon_subcategory_id)
select h.id, a.id from public.categories h, public.categories a
where h.slug = 'cruises-charters' and a.slug = 'thrills-on-the-water';

alter table public.package_rules enable row level security;
revoke all on public.package_rules from anon, authenticated;
grant select on public.package_rules to anon, authenticated;
grant all on public.package_rules to service_role;
create policy "public reads the package rule" on public.package_rules
  for select to anon, authenticated using (true);

-- A package is one booking that also takes seats on the bundled activity.
alter table public.bookings
  add column package_item_id uuid references public.items (id) on delete restrict;

-- Seats: a booking can now claim two items, so one lock covers all seat changes
-- (two per-item locks could deadlock; the volume here is small).
create or replace function public.lock_item(p_item_id uuid) returns void
language sql set search_path = '' as
$$ select pg_advisory_xact_lock(hashtextextended('seats', 0)) $$;

create or replace function public.has_capacity(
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
             where (b.item_id = p_item_id or b.package_item_id = p_item_id)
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

-- True when the booked item, and any bundled one, still have room.
create function public.booking_has_capacity(p_booking public.bookings) returns boolean
language sql stable set search_path = '' as $$
  select public.has_capacity(p_booking.item_id, p_booking.date, p_booking.end_date, p_booking.guests, p_booking.id)
    and (p_booking.package_item_id is null or public.has_capacity(
      p_booking.package_item_id, p_booking.date, p_booking.end_date, p_booking.guests, p_booking.id))
$$;

-- Published, live, and in a collection that is not "coming soon".
create function public.is_bookable(p_item public.items) returns boolean
language sql stable set search_path = '' as $$
  select p_item.is_published and p_item.status = 'live'
    and exists (select 1 from public.categories c where c.id = p_item.category_id and c.status = 'live')
$$;

create or replace function public.create_booking(p jsonb) returns uuid
language plpgsql set search_path = '' as $$
declare
  v_item public.items%rowtype;
  v_package public.items%rowtype;
  v_package_id uuid := nullif(p ->> 'package_item_id', '')::uuid;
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

  select * into v_item from public.items where id = (p ->> 'item_id')::uuid;
  if not found or not public.is_bookable(v_item) then
    raise exception 'ITEM_UNAVAILABLE';
  end if;
  if v_package_id is not null then
    select * into v_package from public.items where id = v_package_id;
    if not found or not public.is_bookable(v_package) or not exists (
        select 1 from public.package_rules r
        where r.host_subcategory_id = v_item.subcategory_id
          and r.addon_subcategory_id = v_package.subcategory_id) then
      raise exception 'ITEM_UNAVAILABLE';
    end if;
  end if;
  if v_date < public.mauritius_today() or (v_end is not null and v_end < v_date) then
    raise exception 'INVALID_DATE';
  end if;
  if v_guests > least(v_item.max_guests, v_package.max_guests) then -- least() skips TBC
    raise exception 'TOO_MANY_GUESTS';
  end if;

  perform public.lock_item(v_item.id);
  if not public.has_capacity(v_item.id, v_date, v_end, v_guests)
     or (v_package_id is not null and not public.has_capacity(v_package_id, v_date, v_end, v_guests)) then
    raise exception 'SOLD_OUT';
  end if;

  insert into public.customers (email, name, phone)
  values (v_email, p -> 'contact' ->> 'name', p -> 'contact' ->> 'phone')
  on conflict (email) do nothing;
  select id into v_customer from public.customers where email = v_email;

  insert into public.bookings (
    reference, item_id, package_item_id, customer_id, parent_booking_id, date, end_date, guests,
    total, deposit, status, add_ons, contact, hotel, pickup_time, notes, hold_expires_at
  ) values (
    p ->> 'reference', v_item.id, v_package_id, v_customer, nullif(p ->> 'parent_booking_id', '')::uuid,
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

-- As before, with capacity checked for the bundled activity too.
create or replace function public.payment_blocker(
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
  if p_booking.status = 'awaiting_payment' and not public.booking_has_capacity(p_booking) then
    return 'sold_out';
  end if;
  return null;
end $$;

create or replace function public.issue_payment_link(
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
    if not public.booking_has_capacity(v_booking) then
      raise exception 'SOLD_OUT';
    end if;
    update public.bookings
    set total = v_booking.total, deposit = v_booking.deposit,
        status = 'awaiting_payment', hold_expires_at = p_expires_at
    where id = p_booking_id;
  end if;

  update public.payments set status = 'void'
  where booking_id = p_booking_id and status in ('created', 'failed', 'capturing'); -- capturing: stale only

  insert into public.payments (booking_id, purpose, amount, token_hash, expires_at)
  values (p_booking_id, p_purpose, p_amount, p_token_hash, p_expires_at)
  returning id into v_payment;
  return v_payment;
end $$;

revoke execute on function public.booking_has_capacity(public.bookings), public.is_bookable(public.items)
  from public, anon, authenticated;
grant execute on function public.booking_has_capacity(public.bookings), public.is_bookable(public.items)
  to service_role;

-- Remove the earlier sample catalogue from databases that were seeded with it.
-- Anything with a booking is only unpublished, so records are kept.
delete from public.offers where is_placeholder;
delete from public.add_ons where is_placeholder;
delete from public.item_moments;
update public.items set is_published = false
where type = 'activity' and is_placeholder;
delete from public.items i
where i.type = 'activity' and i.is_placeholder
  and not exists (select 1 from public.bookings b where b.item_id = i.id);
