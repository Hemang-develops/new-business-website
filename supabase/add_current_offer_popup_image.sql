alter table public.storefront_global_content
  add column if not exists current_offer_popup_image_url text not null default '';
