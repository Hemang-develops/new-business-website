alter table public.storefront_global_content
  add column if not exists current_offer_popup_enabled boolean not null default false,
  add column if not exists current_offer_popup_title text not null default '',
  add column if not exists current_offer_popup_message text not null default '',
  add column if not exists current_offer_popup_cta_label text not null default 'Explore the offer',
  add column if not exists current_offer_popup_cta_href text not null default '/buy';