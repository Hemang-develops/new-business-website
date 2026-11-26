alter table public.storefront_global_content
  add column if not exists legal_privacy_policy_doc_url text,
  add column if not exists legal_terms_of_service_doc_url text,
  add column if not exists legal_cookie_policy_doc_url text,
  add column if not exists legal_privacy_policy_content text,
  add column if not exists legal_terms_of_service_content text,
  add column if not exists legal_cookie_policy_content text;
