-- Launch content. Safe to run more than once: it never overwrites what is there.
--
-- ACTIVITIES are the owner's catalogue. Only the names, coasts and grouping were
-- supplied. Price, price unit, duration, maximum guests, inclusions, exclusions
-- and booking mode are TBC (NULL or an empty list): do not fill them with guesses.
-- While the booking mode is TBC an activity is "Request to book".
--
-- SERVICES, STAYS and VEHICLES below the activities are still PLACEHOLDERS
-- (is_placeholder = true): labelled on the site, hidden from search engines, and
-- never sold with live PayPal keys.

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
   'nature-adventure', 'island', null, 'Pieter Both', 20)
)
insert into public.items (type, slug, title, summary, description, category_id, subcategory_id, area,
  location_name, sort_order, is_published, status)
select 'activity', s.slug, s.title, s.summary, s.description, c.id, sub.id, s.area, s.location_name,
  s.sort_order, true, 'live'
from seed s
join public.categories c on c.slug = s.collection
join public.categories sub on sub.slug = s.subcategory
on conflict (slug) do nothing;

-- Part of the Guided City Tour, not an activity of its own. Price TBC, and whether
-- it is included in the tour or charged extra is TBC too.
insert into public.add_ons (slug, name, description, price, price_unit, is_published, subcategory_id, sort_order)
select 'mauritian-street-food', 'Mauritian Street Food Experience',
  'Taste Mauritian street food as part of the Guided City Tour in Port Louis.',
  null, 'per_person', true, c.id, 1
from public.categories c where c.slug = 'taste-of-mauritius'
on conflict (slug) do nothing;

insert into public.item_add_ons (item_id, add_on_id)
select i.id, a.id from public.items i, public.add_ons a
where i.slug = 'guided-city-tour-port-louis' and a.slug = 'mauritian-street-food'
on conflict do nothing;

-- Services, stays and vehicles (placeholders) --------------------------------------

with seed (type, slug, title, summary, description, price, price_unit, duration, max_guests,
           category, area, location_name, request_only, enquiry_only, inclusions, exclusions, sort_order) as (
  values
  -- Services
  ('service', 'private-guides', 'Private Guides',
   'Someone who knows the island, only for you.',
   'Chauffeur-guides and specialist guides for your days on the island. Tell us what you would like to see and a planner replies with the right person and the price.',
   150, 'per_day', 'By the day', 8, 'services', null, 'Island-wide', true, false,
   array['Guide matched to your interests (to be confirmed)'], array['Entrance tickets', 'Meals'], 40),
  ('service', 'concierge', 'Concierge',
   'Tables, tickets and little surprises, arranged.',
   'Restaurant tables, tickets, celebrations and special requests. Send us your wishes and a planner replies with a quote.',
   null, 'per_group', null, null, 'services', null, 'Island-wide', false, true,
   array['Planner assistance (to be confirmed)'], array['Third-party charges'], 41),
  ('service', 'chauffeur-transfers', 'Chauffeur Transfers',
   'Arrive and depart in comfort.',
   'Airport and hotel transfers with a chauffeur at a fixed price per transfer. See the Transport page for the vehicles.',
   65, 'per_transfer', 'One way', 3, 'services', null, 'Airport and hotels', false, false,
   array['Chauffeur and saloon car (to be confirmed)', 'Meet and greet (to be confirmed)'], array['Extra stops'], 42),
  -- Stays (enquiry only)
  ('stay', 'sample-resort-north', 'Sample Resort North',
   'A placeholder resort on the north coast.',
   'This is a placeholder. Real partner hotels will replace it.',
   null, 'per_night', null, null, 'stays', 'north', 'North coast', false, true,
   array[]::text[], array[]::text[], 50),
  ('stay', 'sample-villa-le-morne', 'Sample Villa Le Morne',
   'A placeholder villa below Le Morne.',
   'This is a placeholder. Real partner villas will replace it.',
   null, 'per_night', null, null, 'stays', 'le-morne', 'Le Morne', false, true,
   array[]::text[], array[]::text[], 51),
  -- Vehicles (request to book)
  ('vehicle', 'chauffeur-saloon', 'Chauffeur Saloon',
   'Up to 3 guests and 3 large cases.',
   'A saloon with chauffeur. The exact model is to be confirmed.',
   65, 'per_transfer', null, 3, 'transport', null, 'Island-wide', true, false,
   array['Chauffeur', '3 large suitcases (to be confirmed)'], array[]::text[], 60),
  ('vehicle', 'chauffeur-suv', 'Chauffeur SUV',
   'Up to 5 guests and 4 large cases.',
   'An SUV with chauffeur. The exact model is to be confirmed.',
   90, 'per_transfer', null, 5, 'transport', null, 'Island-wide', true, false,
   array['Chauffeur', '4 large suitcases (to be confirmed)'], array[]::text[], 61),
  ('vehicle', 'chauffeur-minivan', 'Chauffeur Minivan',
   'Up to 7 guests and 6 large cases.',
   'A minivan with chauffeur for families and groups. The exact model is to be confirmed.',
   115, 'per_transfer', null, 7, 'transport', null, 'Island-wide', true, false,
   array['Chauffeur', '6 large suitcases (to be confirmed)'], array[]::text[], 62)
)
insert into public.items (type, slug, title, summary, description, price, price_unit, duration, max_guests,
  category_id, area, location_name, request_only, enquiry_only, inclusions, exclusions, sort_order,
  is_published, is_placeholder)
select s.type, s.slug, s.title, s.summary, s.description, s.price::numeric, s.price_unit, s.duration,
  s.max_guests::integer, c.id, s.area, s.location_name, s.request_only, s.enquiry_only, s.inclusions,
  s.exclusions, s.sort_order, true, true
from seed s join public.categories c on c.slug = s.category
on conflict (slug) do nothing;


-- FAQs for the placeholder items only, worded so nothing reads like a promise.
insert into public.faqs (item_id, question, answer, sort_order)
select i.id, q.question, q.answer, q.sort_order
from public.items i
cross join (values
  ('What should I bring?', 'Placeholder: the packing list for this item will be added.', 1),
  ('What happens if the weather changes?', 'Placeholder: the weather plan will be added once confirmed.', 2),
  ('Can I cancel?', 'Placeholder: see the cancellation page. The final terms are awaiting review.', 3)
) as q (question, answer, sort_order)
where i.is_placeholder and not exists (select 1 from public.faqs f where f.item_id = i.id);
