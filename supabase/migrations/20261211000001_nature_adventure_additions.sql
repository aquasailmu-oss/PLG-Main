-- Three more Nature and Adventure activities. Only the names were supplied, so the
-- coast, price, price unit, duration, maximum guests, inclusions, exclusions and
-- booking mode are TBC (empty). Safe to run more than once.
insert into public.items (type, slug, title, summary, description, category_id, subcategory_id, area,
  location_name, sort_order, is_published, status)
select 'activity', s.slug, s.title, s.summary, s.description, c.id, sub.id, null, s.location_name, s.sort_order, true, 'live'
from (values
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
) as s (slug, title, summary, description, subcategory, collection, area, location_name, sort_order)
join public.categories c on c.slug = s.collection
join public.categories sub on sub.slug = s.subcategory
on conflict (slug) do nothing;
