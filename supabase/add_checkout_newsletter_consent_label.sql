alter table public.storefront_global_content
  add column if not exists newsletter_consent_label text not null default 'Keep me in the circle — occasional letters from Nehal about new offerings, spells, and openings. Optional; unsubscribe anytime.';
