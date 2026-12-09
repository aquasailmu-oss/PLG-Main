-- Two-vehicle fleet (kept in code and data/transport.json, not in items), the
-- Services section removed, and a launch-news list for Stays.

-- Vehicles are no longer items. One with bookings is kept, as an unpublished service.
update public.items set type = 'service', is_published = false,
  category_id = (select id from public.categories where slug = 'services')
where type = 'vehicle' and exists (select 1 from public.bookings b where b.item_id = items.id);
delete from public.items where type = 'vehicle';

alter table public.items drop constraint items_type_check;
alter table public.items add constraint items_type_check check (type in ('activity', 'service', 'stay'));
alter table public.items drop constraint vehicles_are_never_instant;

-- Services: only the airport transfer remains, and it is booked on the Transport page.
-- Anything else is removed, or unpublished if it has bookings.
update public.items set is_published = false where type = 'service' and slug <> 'airport-transfers';
delete from public.items i
where i.type = 'service' and i.slug <> 'airport-transfers'
  and not exists (select 1 from public.bookings b where b.item_id = i.id or b.package_item_id = i.id);

-- Stays: nothing is listed. Sample stays are removed.
update public.items set is_published = false where type = 'stay';
delete from public.items i
where i.type = 'stay' and not exists (select 1 from public.bookings b where b.item_id = i.id);

-- People who asked to hear when Stays launches. Server access only.
create table public.launch_signups (
  id uuid primary key default gen_random_uuid(),
  email text not null check (email = lower(email) and length(email) <= 200),
  topic text not null default 'stays' check (topic in ('stays')),
  created_at timestamptz not null default now(),
  unique (email, topic)
);
alter table public.launch_signups enable row level security;
revoke all on public.launch_signups from anon, authenticated;
grant all on public.launch_signups to service_role;
