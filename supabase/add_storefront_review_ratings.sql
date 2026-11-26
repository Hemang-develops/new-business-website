begin;

alter table public.storefront_reviews
  add column if not exists rating smallint;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conrelid = 'public.storefront_reviews'::regclass
      and conname = 'storefront_reviews_rating_range'
  ) then
    alter table public.storefront_reviews
      add constraint storefront_reviews_rating_range
      check (rating is null or rating between 1 and 5);
  end if;
end $$;

commit;
