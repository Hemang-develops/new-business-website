-- Fix storefront_site_settings_composed_v to properly read from storefront_theme_settings.
-- Run this in your Supabase SQL Editor (Dashboard -> SQL Editor).

-- 1. Drop the existing view first (PostgreSQL error 42P16 occurs if you change columns with CREATE OR REPLACE)
drop view if exists public.storefront_site_settings_composed_v;

-- 2. Re-create the view joining storefront_theme_settings, storefront_footer_settings, and storefront_faq_settings
create view public.storefront_site_settings_composed_v as
select
  b.id,
  b.nav_title as brand_nav_title,
  b.full_title as brand_full_title,
  b.footer_tagline as brand_footer_tagline,
  b.shop_label as brand_shop_label,
  b.shop_href as brand_shop_href,
  b.support_email as brand_support_email,
  coalesce(t.primary_color, '#c9975c') as theme_primary,
  coalesce(t.primary_light_color, '#754630') as theme_primary_light,
  coalesce(t.secondary_color, '#756276') as theme_secondary,
  coalesce(t.accent_color, '#9a623d') as theme_accent,
  coalesce(t.dark_color, '#f2e8d8') as theme_dark,
  b.profile_image_url,
  b.profile_image_alt,
  b.profile_role_label,
  f.intro_eyebrow as footer_intro_eyebrow,
  f.intro_heading as footer_intro_heading,
  f.status_label as footer_status_label,
  f.terms_label as footer_terms_label,
  f.terms_href as footer_terms_href,
  f.privacy_label as footer_privacy_label,
  f.privacy_href as footer_privacy_href,
  f.newsletter_form_action,
  coalesce(q.faqs, '[]'::jsonb) as faqs,
  greatest(
    coalesce(b.updated_at, '-infinity'::timestamptz),
    coalesce(t.updated_at, '-infinity'::timestamptz),
    coalesce(f.updated_at, '-infinity'::timestamptz),
    coalesce(q.updated_at, '-infinity'::timestamptz)
  ) as updated_at
from public.storefront_brand_settings b
left join public.storefront_theme_settings t on t.id = b.id
left join public.storefront_footer_settings f on f.id = b.id
left join public.storefront_faq_settings q on q.id = b.id
where b.id = 1;

-- 3. Re-grant select access
grant select on public.storefront_site_settings_composed_v to anon, authenticated;
