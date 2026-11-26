begin;

create table if not exists public.storefront_customer_reviews (
  id uuid primary key default gen_random_uuid(),
  offering_id text not null references public.storefront_offerings(id) on delete cascade,
  order_number text not null check (char_length(btrim(order_number)) between 1 and 100),
  customer_name text check (customer_name is null or char_length(customer_name) <= 100),
  rating smallint not null check (rating between 1 and 5),
  review text not null check (char_length(btrim(review)) between 1 and 2000),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);

create unique index if not exists storefront_customer_reviews_order_offering_idx
  on public.storefront_customer_reviews (lower(btrim(order_number)), offering_id);
create index if not exists storefront_customer_reviews_status_created_idx
  on public.storefront_customer_reviews (status, created_at desc);

alter table public.storefront_customer_reviews enable row level security;

create or replace view public.storefront_customer_reviews_public
  with (security_barrier = true)
as
  -- Keep order_number private while exposing only approved review details.
  select id, offering_id, customer_name, rating, review, created_at
  from public.storefront_customer_reviews
  where status = 'approved';

drop policy if exists "Anyone can submit pending customer reviews" on public.storefront_customer_reviews;
create policy "Anyone can submit pending customer reviews"
  on public.storefront_customer_reviews
  for insert
  to anon, authenticated
  with check (status = 'pending');

drop policy if exists "Admins manage customer reviews" on public.storefront_customer_reviews;
create policy "Admins manage customer reviews"
  on public.storefront_customer_reviews
  for all
  to authenticated
  using (public.is_storefront_admin())
  with check (public.is_storefront_admin());

revoke all on public.storefront_customer_reviews from anon, authenticated;
grant insert (offering_id, order_number, customer_name, rating, review)
  on public.storefront_customer_reviews to anon, authenticated;
grant select, update, delete on public.storefront_customer_reviews to authenticated;
grant select on public.storefront_customer_reviews_public to anon, authenticated;

commit;
