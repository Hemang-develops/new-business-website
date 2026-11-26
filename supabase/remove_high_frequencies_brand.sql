-- Replace saved brand copy for existing storefronts. Contact email/social handles are retained.
update public.storefront_global_content
set
  brand_nav_title = 'NEHAL',
  brand_full_title = 'Nehal Patel',
  brand_footer_tagline = replace(brand_footer_tagline, 'High Frequencies 11', 'Nehal Patel'),
  footer_intro_eyebrow = 'Manifestation & spiritual guidance',
  footer_intro_heading = replace(footer_intro_heading, 'High Frequencies 11', 'Nehal Patel')
where concat_ws(' ', brand_nav_title, brand_full_title, brand_footer_tagline,
  footer_intro_eyebrow, footer_intro_heading) ilike '%High Frequencies 11%';

update public.storefront_site_sections
set
  eyebrow = replace(eyebrow, 'High Frequencies 11', 'Nehal Patel'),
  heading = replace(heading, 'High Frequencies 11', 'Nehal Patel'),
  description = replace(description, 'High Frequencies 11', 'Nehal Patel'),
  supporting_eyebrow = replace(supporting_eyebrow, 'High Frequencies 11', 'Nehal Patel'),
  supporting_heading = replace(supporting_heading, 'High Frequencies 11', 'Nehal Patel'),
  supporting_description = replace(supporting_description, 'High Frequencies 11', 'Nehal Patel'),
  form_description = replace(form_description, 'High Frequencies 11', 'Nehal Patel'),
  form_disclaimer = replace(form_disclaimer, 'High Frequencies 11', 'Nehal Patel')
where concat_ws(' ', eyebrow, heading, description, supporting_eyebrow,
  supporting_heading, supporting_description, form_description, form_disclaimer)
  ilike '%High Frequencies 11%';

update public.storefront_site_section_items
set
  title = replace(title, 'High Frequencies 11', 'Nehal Patel'),
  description = replace(description, 'High Frequencies 11', 'Nehal Patel'),
  label = replace(label, 'High Frequencies 11', 'Nehal Patel'),
  image_alt = replace(image_alt, 'High Frequencies 11', 'Nehal Patel')
where concat_ws(' ', title, description, label, image_alt) ilike '%High Frequencies 11%';
