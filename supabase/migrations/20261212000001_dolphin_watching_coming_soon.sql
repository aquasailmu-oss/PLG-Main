-- Dolphin Watching is coming soon: it stays listed, but cannot be booked and shows no price.
update public.items set status = 'coming_soon' where slug = 'dolphin-watching';
