-- PrimaLuxGo MVP schema. Classification follows build plan section 1.2.

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  -- collection = Ocean, Island, Sky; moment = Signature Moments occasion
  kind text not null check (kind in ('collection', 'moment', 'stays', 'transport', 'services')),
  description text not null default '',
  sort_order integer not null default 0
);

-- The classification is structural, so it ships with the schema (not the seed).
insert into public.categories (slug, name, kind, description, sort_order) values
  ('ocean', 'Ocean', 'collection', 'The lagoon, privately yours.', 1),
  ('island', 'Island', 'collection', 'Mauritius beyond the resort.', 2),
  ('sky', 'Sky', 'collection', 'See the island from above.', 3),
  ('romance', 'Romance', 'moment', 'Quiet hours for two.', 10),
  ('family', 'Family', 'moment', 'Days everyone remembers.', 11),
  ('celebrations', 'Celebrations', 'moment', 'Mark the occasion, privately.', 12),
  ('adventure', 'Adventure', 'moment', 'Higher, deeper, further.', 13),
  ('stays', 'Stays', 'stays', 'Where you stay.', 20),
  ('transport', 'Transport', 'transport', 'Arrive in comfort.', 21),
  ('services', 'Services', 'services', 'Everything we arrange.', 22);

create table public.items (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('activity', 'service', 'stay', 'vehicle')),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null check (length(title) between 1 and 160),
  summary text not null default '',
  description text not null default '',
  price numeric(10, 2) check (price >= 0), -- null = price on request
  currency text not null default 'EUR' check (currency = 'EUR'),
  price_unit text not null default 'per_person'
    check (price_unit in ('per_person', 'per_group', 'per_transfer', 'per_day', 'per_night', 'per_hour')),
  duration text,
  max_guests integer check (max_guests between 1 and 500),
  category_id uuid not null references public.categories (id),
  youtube_url text,
  inclusions text[] not null default '{}',
  exclusions text[] not null default '{}',
  location_name text,
  area text check (area in ('north', 'north-west', 'west', 'south-west', 'le-morne', 'south-east', 'east', 'central')),
  is_published boolean not null default false,
  request_only boolean not null default false,
  enquiry_only boolean not null default false,
  is_placeholder boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint stays_are_enquiry_only check (type <> 'stay' or enquiry_only),
  constraint vehicles_are_never_instant check (type <> 'vehicle' or request_only or enquiry_only)
);
create index items_type_idx on public.items (type, is_published, sort_order);
create index items_category_idx on public.items (category_id);

create table public.item_moments (
  item_id uuid not null references public.items (id) on delete cascade,
  category_id uuid not null references public.categories (id) on delete cascade,
  primary key (item_id, category_id)
);

create table public.item_images (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items (id) on delete cascade,
  path text not null unique, -- object path in the "item-images" storage bucket
  alt text not null check (length(alt) between 1 and 300),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
create index item_images_item_idx on public.item_images (item_id, sort_order);

create table public.faqs (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items (id) on delete cascade,
  question text not null,
  answer text not null,
  sort_order integer not null default 0
);
create index faqs_item_idx on public.faqs (item_id, sort_order);

-- No row for a date = open (limited only by items.max_guests per booking).
-- A row caps the total guests bookable that date. capacity 0 = blackout.
create table public.availability (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items (id) on delete cascade,
  date date not null,
  capacity integer not null check (capacity >= 0),
  unique (item_id, date)
);

-- Add-ons have no page of their own (plan 1.2): options inside an activity or service.
create table public.add_ons (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null default '',
  price numeric(10, 2) not null check (price >= 0),
  price_unit text not null default 'per_booking' check (price_unit in ('per_booking', 'per_person')),
  is_published boolean not null default false,
  is_placeholder boolean not null default false,
  sort_order integer not null default 0
);

create table public.item_add_ons (
  item_id uuid not null references public.items (id) on delete cascade,
  add_on_id uuid not null references public.add_ons (id) on delete cascade,
  primary key (item_id, add_on_id)
);

-- Offers are invitations that point at an item (plan 1.2).
create table public.offers (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items (id) on delete cascade,
  headline text not null,
  description text not null default '',
  badge text,
  price_from numeric(10, 2) check (price_from >= 0),
  valid_from date,
  valid_to date,
  is_published boolean not null default false,
  is_placeholder boolean not null default false,
  sort_order integer not null default 0,
  check (valid_to is null or valid_from is null or valid_to >= valid_from)
);

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email)),
  name text not null,
  phone text,
  created_at timestamptz not null default now()
);

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  item_id uuid not null references public.items (id) on delete restrict,
  customer_id uuid not null references public.customers (id) on delete restrict,
  parent_booking_id uuid references public.bookings (id) on delete set null, -- vehicle add-on
  date date not null,
  end_date date,
  guests integer not null check (guests > 0),
  total numeric(10, 2) check (total >= 0), -- null until a planner confirms a price
  deposit numeric(10, 2) check (deposit >= 0),
  currency text not null default 'EUR' check (currency = 'EUR'),
  status text not null
    check (status in ('requested', 'awaiting_payment', 'deposit_paid', 'paid', 'completed', 'cancelled', 'refunded')),
  payment_intent_id text, -- provider order id of the latest captured payment
  add_ons jsonb not null default '[]', -- price snapshot at booking time
  -- contact details as typed for this booking (customers keeps the first seen)
  contact jsonb not null,
  hotel text,
  pickup_time text,
  notes text,
  admin_notes text,
  hold_expires_at timestamptz, -- an unpaid instant booking holds its seats until then
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date is null or end_date >= date)
);
create index bookings_item_date_idx on public.bookings (item_id, date);
create index bookings_status_idx on public.bookings (status, date);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings (id) on delete cascade,
  purpose text not null check (purpose in ('deposit', 'balance', 'full')),
  amount numeric(10, 2) not null check (amount > 0),
  currency text not null default 'EUR' check (currency = 'EUR'),
  status text not null default 'created'
    check (status in ('created', 'capturing', 'pending', 'paid', 'failed', 'partially_refunded', 'refunded', 'review', 'void')),
  provider text,
  provider_order_id text unique, -- PayPal order id
  provider_capture_id text unique, -- PayPal capture id
  refunded_amount numeric(10, 2) not null default 0,
  token_hash text not null unique, -- SHA-256 of the token in the payment link
  expires_at timestamptz not null,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index payments_booking_idx on public.payments (booking_id);

-- Webhook and refund idempotency.
create table public.payment_events (
  id text primary key,
  type text not null,
  payment_id uuid references public.payments (id) on delete set null,
  amount numeric(10, 2),
  created_at timestamptz not null default now()
);

create table public.enquiries (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('contact', 'item')),
  item_id uuid references public.items (id) on delete set null,
  customer_id uuid references public.customers (id) on delete set null,
  contact jsonb not null,
  date_from date,
  date_to date,
  guests integer check (guests > 0),
  message text not null default '',
  status text not null default 'new' check (status in ('new', 'handled')),
  created_at timestamptz not null default now()
);

create table public.rate_limits (
  key text not null,
  created_at timestamptz not null default now()
);
create index rate_limits_key_idx on public.rate_limits (key, created_at);

create function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger items_touch before update on public.items for each row execute function public.touch_updated_at();
create trigger bookings_touch before update on public.bookings for each row execute function public.touch_updated_at();
create trigger payments_touch before update on public.payments for each row execute function public.touch_updated_at();

-- Every item belongs to exactly one class that matches its type (plan 1.2).
create function public.check_item_class() returns trigger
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
  return new;
end $$;

create trigger items_class before insert or update of type, category_id on public.items
  for each row execute function public.check_item_class();
