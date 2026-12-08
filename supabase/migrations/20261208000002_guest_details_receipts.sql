-- Lead guest identification, and numbered receipts.

-- Sensitive personal data, kept apart from the booking so that it is only read
-- where it is needed (the admin booking page). Server access only.
create table public.booking_guests (
  booking_id uuid primary key references public.bookings (id) on delete cascade,
  full_name text not null,
  id_number text not null, -- national identity card or passport
  age integer not null check (age between 1 and 120),
  gender text not null check (gender in ('female', 'male', 'other', 'undisclosed')),
  created_at timestamptz not null default now()
);

alter table public.booking_guests enable row level security;
revoke all on public.booking_guests from anon, authenticated;
grant all on public.booking_guests to service_role;

-- The booking and its guest details are saved together or not at all.
create function public.create_booking_with_guest(p jsonb) returns uuid
language plpgsql set search_path = '' as $$
declare
  v_booking uuid := public.create_booking(p);
begin
  insert into public.booking_guests (booking_id, full_name, id_number, age, gender)
  values (
    v_booking, p -> 'guest' ->> 'full_name', p -> 'guest' ->> 'id_number',
    (p -> 'guest' ->> 'age')::integer, p -> 'guest' ->> 'gender'
  );
  return v_booking;
end $$;

-- Receipts: one per payment received, numbered PLG-R-<year>-000001 without gaps.
-- The counter moves in the same transaction as the payment, so a rollback
-- returns the number.
create table public.receipt_counters (
  year integer primary key,
  last integer not null
);
alter table public.receipt_counters enable row level security;
revoke all on public.receipt_counters from anon, authenticated;
grant all on public.receipt_counters to service_role;

alter table public.payments add column receipt_number text unique;

create function public.assign_receipt_number() returns trigger
language plpgsql set search_path = '' as $$
declare
  v_year integer := extract(year from coalesce(new.paid_at, now()) at time zone 'Indian/Mauritius');
  v_next integer;
begin
  insert into public.receipt_counters as c (year, last) values (v_year, 1)
  on conflict (year) do update set last = c.last + 1
  returning last into v_next;
  new.receipt_number := 'PLG-R-' || v_year || '-' || lpad(v_next::text, 6, '0');
  return new;
end $$;

create trigger payments_receipt before update on public.payments
  for each row when (new.status = 'paid' and old.status is distinct from 'paid' and new.receipt_number is null)
  execute function public.assign_receipt_number();

revoke execute on function public.create_booking_with_guest(jsonb), public.assign_receipt_number()
  from public, anon, authenticated;
grant execute on function public.create_booking_with_guest(jsonb), public.assign_receipt_number()
  to service_role;
