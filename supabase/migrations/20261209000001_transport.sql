-- Private transport and airport transfers as part of one order; Stays coming soon.

alter table public.bookings
  add column lines jsonb not null default '[]',   -- the itemised bill
  add column transport jsonb,                     -- pickup and drop-off
  add column airport jsonb;                       -- direction, flights, places, luggage

-- Booking, guest and order details are saved together or not at all.
create function public.create_order(p jsonb) returns uuid
language plpgsql set search_path = '' as $$
declare
  v_booking uuid := public.create_booking_with_guest(p);
begin
  update public.bookings
  set lines = coalesce(p -> 'lines', '[]'::jsonb),
      transport = nullif(p -> 'transport', 'null'::jsonb),
      airport = nullif(p -> 'airport', 'null'::jsonb)
  where id = v_booking;
  return v_booking;
end $$;

revoke execute on function public.create_order(jsonb) from public, anon, authenticated;
grant execute on function public.create_order(jsonb) to service_role;

-- Stays: coming soon. Listings are hidden, not deleted.
update public.categories set status = 'coming_soon' where slug = 'stays';
update public.items set is_published = false where type = 'stay';

-- The sample vehicles and the sample transfer service are retired: transport is
-- now priced by journey (data/transport.json). Kept in the admin as drafts.
update public.items set is_published = false
where is_placeholder and (type = 'vehicle' or slug = 'chauffeur-transfers');

-- Airport transfers. Price comes from the journey; booking mode, capacity and
-- what is included are TBC.
insert into public.items (type, slug, title, summary, description, category_id, location_name, area, sort_order,
  is_published, request_only)
select 'service', 'airport-transfers', 'Airport Transfers',
  'To and from Sir Seewoosagur Ramgoolam International Airport.',
  'Book a transfer from Sir Seewoosagur Ramgoolam International Airport, back to it, or both ways. It can be booked on its own or together with an activity.',
  c.id, 'Sir Seewoosagur Ramgoolam International Airport', 'south-east', 39, true, null
from public.categories c where c.slug = 'services'
on conflict (slug) do nothing;

-- No transport claim in the guides placeholder.
update public.items set description = replace(description, 'Chauffeur-guides and specialist guides', 'Guides')
where slug = 'private-guides' and is_placeholder;
