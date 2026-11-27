-- Launch content from the build plan (sections 12.7 and 17).
--
-- EVERY item here is a PLACEHOLDER (is_placeholder = true): the Aquasail price
-- list was not available, so prices, durations, capacities, inclusions and FAQs
-- are samples, not offers. The site labels them, keeps them out of search
-- engines, and refuses online payment for them when PayPal is in live mode.
-- Replace the content in /admin, then untick "Placeholder".
--
-- Safe to run more than once.

with seed (type, slug, title, summary, description, price, price_unit, duration, max_guests,
           category, area, location_name, request_only, enquiry_only, inclusions, exclusions, sort_order) as (
  values
  -- Ocean
  ('activity', 'private-catamaran-day', 'Private Catamaran Day',
   'The lagoon, privately yours.',
   'Step aboard before the harbour wakes. Your skipper takes the catamaran out past the reef while the lagoon turns from slate to glass, with time to swim and lunch on board.',
   1140, 'per_group', '7 hours', 6, 'ocean', 'east', 'East coast lagoon (departure point to be confirmed)', true, false,
   array['Private boat and crew (to be confirmed)', 'Lunch on board (to be confirmed)', 'Snorkelling equipment (to be confirmed)'],
   array['Hotel transfers unless added', 'Gratuities'], 10),
  ('activity', 'private-sunset-cruise', 'Private Sunset Cruise',
   'Champagne as the sun goes down.',
   'A private evening sail along the coast, timed so that you are on the water as the light turns gold.',
   650, 'per_group', '2.5 hours', 6, 'ocean', 'west', 'West coast (departure point to be confirmed)', true, false,
   array['Private boat and crew (to be confirmed)', 'Drinks on board (to be confirmed)'],
   array['Hotel transfers unless added'], 11),
  ('activity', 'private-parasailing', 'Private Parasailing',
   'Rise above the reef.',
   'Take off from the boat and see the colours of the lagoon from the air. Flights depend on wind and sea conditions.',
   75, 'per_person', '1 hour', 4, 'ocean', 'north', 'North coast (departure point to be confirmed)', true, false,
   array['Boat and equipment (to be confirmed)'], array['Hotel transfers unless added'], 12),
  ('activity', 'blue-bay-snorkelling', 'Blue Bay Snorkelling',
   'Coral gardens in the marine park.',
   'Your boatman takes you over the coral of Blue Bay Marine Park, with time to float, look and rest.',
   55, 'per_person', '2 hours', 8, 'ocean', 'south-east', 'Blue Bay', false, false,
   array['Boat trip (to be confirmed)', 'Mask, snorkel and fins (to be confirmed)'],
   array['Hotel transfers unless added', 'Towels'], 13),
  -- Island
  ('activity', 'le-morne-sunrise-hike', 'Le Morne Sunrise Hike',
   'Dawn from the mountain.',
   'Meet your guide in the dark and climb as the sky lightens over the south-west lagoon.',
   90, 'per_person', '4 hours', 8, 'island', 'le-morne', 'Le Morne', false, false,
   array['Private guide (to be confirmed)', 'Water (to be confirmed)'],
   array['Hiking shoes', 'Hotel transfers unless added'], 20),
  ('activity', 'chauffeur-guide-south', 'Chauffeur-Guide Day in the South',
   'Chamarel, coloured earth and Grand Bassin.',
   'A full day in your own car with a chauffeur-guide through the south and south-west, at your pace.',
   180, 'per_group', '8 hours', 4, 'island', 'south-west', 'Chamarel', false, false,
   array['Car and chauffeur-guide (to be confirmed)'], array['Entrance tickets', 'Lunch'], 21),
  ('activity', 'rum-distillery-tasting', 'Private Rum Tasting',
   'From sugar cane to the glass.',
   'Visit a distillery, follow the cane from press to barrel and finish with a guided tasting.',
   60, 'per_person', '3 hours', 8, 'island', 'south-west', 'South-west (distillery to be confirmed)', false, false,
   array['Visit and tasting (to be confirmed)'], array['Hotel transfers unless added'], 22),
  ('activity', 'couples-spa-ritual', 'Couple''s Spa Ritual',
   'An unhurried afternoon for two.',
   'Side-by-side treatments followed by time to rest. The spa partner and the programme are to be confirmed.',
   220, 'per_group', '2 hours', 2, 'island', 'west', 'Partner spa to be confirmed', false, false,
   array['Treatments for two (to be confirmed)'], array['Hotel transfers unless added'], 23),
  -- Sky
  ('activity', 'helicopter-scenic-flight', 'Helicopter Scenic Flight',
   'The island from above.',
   'A scenic flight over the south-west coast. Flights depend on weather and are confirmed by a planner.',
   760, 'per_group', '45 minutes', 3, 'sky', 'south-west', 'Departure point to be confirmed', true, false,
   array['Flight with licensed operator (partner to be confirmed)'], array['Hotel transfers unless added'], 30),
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

-- Signature Moments
insert into public.item_moments (item_id, category_id)
select i.id, c.id
from (values
  ('private-sunset-cruise', 'romance'), ('couples-spa-ritual', 'romance'), ('helicopter-scenic-flight', 'romance'),
  ('blue-bay-snorkelling', 'family'), ('chauffeur-guide-south', 'family'),
  ('private-catamaran-day', 'celebrations'), ('private-sunset-cruise', 'celebrations'),
  ('le-morne-sunrise-hike', 'adventure'), ('private-parasailing', 'adventure')
) as m (item_slug, moment_slug)
join public.items i on i.slug = m.item_slug
join public.categories c on c.slug = m.moment_slug
on conflict do nothing;

-- FAQs: placeholders only, so nothing reads like a promise.
insert into public.faqs (item_id, question, answer, sort_order)
select i.id, q.question, q.answer, q.sort_order
from public.items i
cross join (values
  ('What should I bring?', 'Placeholder: the packing list for this item will be added.', 1),
  ('What happens if the weather changes?', 'Placeholder: the weather plan will be added once confirmed.', 2),
  ('Can I cancel?', 'Placeholder: see the cancellation page. The final terms are awaiting review.', 3)
) as q (question, answer, sort_order)
where i.is_placeholder and not exists (select 1 from public.faqs f where f.item_id = i.id);

insert into public.add_ons (slug, name, description, price, price_unit, is_published, is_placeholder, sort_order) values
  ('photographer', 'Photographer', 'A private photographer for your experience.', 150, 'per_booking', true, true, 1),
  ('champagne-cake', 'Champagne and cake', 'For the moment you want to mark.', 80, 'per_booking', true, true, 2),
  ('flowers', 'Flowers', 'Fresh flowers arranged for you.', 45, 'per_booking', true, true, 3),
  ('drone-video', 'Drone video', 'A short film from above, where flying is permitted.', 180, 'per_booking', true, true, 4)
on conflict (slug) do nothing;

insert into public.item_add_ons (item_id, add_on_id)
select i.id, a.id
from public.items i
join public.add_ons a on
  (i.slug in ('private-catamaran-day', 'private-sunset-cruise') and a.slug in ('photographer', 'champagne-cake', 'flowers', 'drone-video'))
  or (i.slug = 'le-morne-sunrise-hike' and a.slug in ('photographer', 'drone-video'))
  or (i.slug in ('couples-spa-ritual', 'helicopter-scenic-flight') and a.slug in ('champagne-cake', 'flowers'))
on conflict do nothing;

insert into public.offers (item_id, headline, description, badge, price_from, is_published, is_placeholder, sort_order)
select i.id, o.headline, o.description, o.badge, i.price, true, true, o.sort_order
from (values
  ('private-catamaran-day', 'Your own lagoon', 'A sample invitation for the private catamaran day.', 'Sample', 1),
  ('private-sunset-cruise', 'An evening for two', 'A sample invitation for the private sunset cruise.', 'Sample', 2),
  ('helicopter-scenic-flight', 'Over the reef', 'A sample invitation for the scenic flight.', 'Sample', 3)
) as o (item_slug, headline, description, badge, sort_order)
join public.items i on i.slug = o.item_slug
where not exists (select 1 from public.offers x where x.item_id = i.id);
