-- Row Level Security. The public (anon) key can only read published content.
-- There are no write policies at all: every write goes through the server with
-- the service role, after the server has checked the admin allow-list.

alter table public.categories enable row level security;
alter table public.items enable row level security;
alter table public.item_moments enable row level security;
alter table public.item_images enable row level security;
alter table public.faqs enable row level security;
alter table public.availability enable row level security;
alter table public.add_ons enable row level security;
alter table public.item_add_ons enable row level security;
alter table public.offers enable row level security;
alter table public.customers enable row level security;
alter table public.bookings enable row level security;
alter table public.payments enable row level security;
alter table public.payment_events enable row level security;
alter table public.enquiries enable row level security;
alter table public.rate_limits enable row level security;

-- Table privileges, explicit so they do not depend on project defaults.
revoke all on all tables in schema public from anon, authenticated;
grant select on
  public.categories, public.items, public.item_moments, public.item_images, public.faqs,
  public.availability, public.add_ons, public.item_add_ons, public.offers
to anon, authenticated;
grant all on all tables in schema public to service_role;

create policy "public reads categories" on public.categories
  for select to anon, authenticated using (true);

create policy "public reads published items" on public.items
  for select to anon, authenticated using (is_published);

create policy "public reads moments of published items" on public.item_moments
  for select to anon, authenticated
  using (exists (select 1 from public.items i where i.id = item_id and i.is_published));

create policy "public reads images of published items" on public.item_images
  for select to anon, authenticated
  using (exists (select 1 from public.items i where i.id = item_id and i.is_published));

create policy "public reads faqs of published items" on public.faqs
  for select to anon, authenticated
  using (exists (select 1 from public.items i where i.id = item_id and i.is_published));

create policy "public reads availability of published items" on public.availability
  for select to anon, authenticated
  using (exists (select 1 from public.items i where i.id = item_id and i.is_published));

create policy "public reads published add-ons" on public.add_ons
  for select to anon, authenticated using (is_published);

create policy "public reads add-on links of published items" on public.item_add_ons
  for select to anon, authenticated
  using (exists (select 1 from public.items i where i.id = item_id and i.is_published));

create policy "public reads published offers" on public.offers
  for select to anon, authenticated
  using (is_published and exists (select 1 from public.items i where i.id = item_id and i.is_published));

-- Functions: server only.
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on all functions in schema public to service_role;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

-- Item pictures: public to read; uploads use signed URLs issued to admins.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('item-images', 'item-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
on conflict (id) do nothing;
