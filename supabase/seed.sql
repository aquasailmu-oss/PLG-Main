-- Launch content. Safe to run more than once: it never overwrites what is there.
--
-- ACTIVITIES are the owner's catalogue. Only the names, coasts and grouping were
-- supplied. Price, price unit, duration, maximum guests, inclusions, exclusions
-- and booking mode are TBC (NULL or an empty list): do not fill them with guesses.
-- While the booking mode is TBC an activity is "Request to book".
--
-- The Airport Transfers item is created by a migration. Stays are coming soon.
-- There are no other services, stays or vehicles.

-- Activities -------------------------------------------------------------------

with seed (slug, title, summary, description, subcategory, collection, area, location_name, sort_order) as (
  values
  ('private-catamaran-5-island-tour', 'Private Catamaran 5 Island Tour',
   'Five islands on the east coast, by private catamaran.',
   'Your own five-island tour on the east coast, aboard a catamaran.',
   'cruises-charters', 'ocean', 'east', null, 10),
  ('private-cataspeed-5-island-tour', 'Private Cataspeed 5 Island Tour',
   'Five islands on the east coast, by private cataspeed.',
   'Your own five-island tour on the east coast, aboard a cataspeed.',
   'cruises-charters', 'ocean', 'east', null, 11),
  ('private-speedboat-5-island-tour', 'Private Speedboat 5 Island Tour',
   'Five islands on the east coast, by private speedboat.',
   'Your own five-island tour on the east coast, aboard a speedboat.',
   'cruises-charters', 'ocean', 'east', null, 12),
  ('tube-riding', 'Tube Riding',
   'On the water, off the east coast.',
   'Take to the water on a tube, on the east coast of Mauritius.',
   'thrills-on-the-water', 'ocean', 'east', null, 13),
  ('parasailing', 'Parasailing',
   'The east coast, seen from above the water.',
   'Rise above the water on a parasail, on the east coast of Mauritius.',
   'thrills-on-the-water', 'ocean', 'east', null, 14),
  ('undersea-walk', 'Undersea Walk',
   'A walk beneath the surface.',
   'Step below the surface for a walk under the sea, on the east coast of Mauritius.',
   'thrills-on-the-water', 'ocean', 'east', null, 15),
  ('dolphin-watching', 'Dolphin Watching',
   'Watch for dolphins off the west coast.',
   'Head out on the west coast of Mauritius to watch for dolphins.',
   'beneath-the-surface', 'ocean', 'west', null, 16),
  ('guided-city-tour-port-louis', 'Guided City Tour, Port Louis',
   'The capital, with a guide.',
   'See Port Louis with a guide. A Mauritian Street Food Experience is available within this tour.',
   'private-journeys', 'island', 'north-west', 'Port Louis', 17),
  ('horse-racing-champ-de-mars', 'Horse Racing Experience at Champ de Mars',
   'Horse racing at the Champ de Mars.',
   'A horse racing experience at the Champ de Mars.',
   'private-journeys', 'island', null, 'Champ de Mars', 18),
  ('le-pouce-mountain-hiking', 'Le Pouce Mountain Hiking',
   'A hike on Le Pouce.',
   'Take to the trail for a hike on Le Pouce mountain.',
   'nature-adventure', 'island', null, 'Le Pouce', 19),
  ('pieter-both-hiking', 'Pieter Both Hiking',
   'A hike on Pieter Both.',
   'Take to the trail for a hike on Pieter Both.',
   'nature-adventure', 'island', null, 'Pieter Both', 20),
  ('minissy-waterfall', 'Minissy Waterfall',
   'A visit to Minissy Waterfall.',
   'Visit Minissy Waterfall.',
   'nature-adventure', 'island', null, 'Minissy Waterfall', 21),
  ('alexander-waterfall', 'Alexander Waterfall',
   'A visit to Alexander Waterfall.',
   'Visit Alexander Waterfall.',
   'nature-adventure', 'island', null, 'Alexander Waterfall', 22),
  ('le-morne-brabant-mountain-climbing', 'Le Morne Brabant Mountain Climbing',
   'A climb of Le Morne Brabant.',
   'Climb Le Morne Brabant mountain.',
   'nature-adventure', 'island', null, 'Le Morne Brabant', 23)
)
insert into public.items (type, slug, title, summary, description, category_id, subcategory_id, area,
  location_name, sort_order, is_published, status)
select 'activity', s.slug, s.title, s.summary, s.description, c.id, sub.id, s.area, s.location_name,
  s.sort_order, true, case when s.slug = 'dolphin-watching' then 'coming_soon' else 'live' end
from seed s
join public.categories c on c.slug = s.collection
join public.categories sub on sub.slug = s.subcategory
on conflict (slug) do nothing;

-- Part of the Guided City Tour, not an activity of its own. Price TBC, and whether
-- it is included in the tour or charged extra is TBC too.
insert into public.add_ons (slug, name, description, price, price_unit, is_published, subcategory_id, sort_order)
select 'mauritian-street-food', 'Mauritian Street Food Experience',
  'Taste Mauritian street food as part of the Guided City Tour in Port Louis.',
  null, null, true, c.id, 1
from public.categories c where c.slug = 'taste-of-mauritius'
on conflict (slug) do nothing;

insert into public.item_add_ons (item_id, add_on_id)
select i.id, a.id from public.items i, public.add_ons a
where i.slug = 'guided-city-tour-port-louis' and a.slug = 'mauritian-street-food'
on conflict do nothing;
