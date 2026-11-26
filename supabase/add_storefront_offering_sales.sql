begin;

alter table public.storefront_offerings
  add column if not exists sale_price_usd numeric(10, 2),
  add column if not exists sale_badge_type text;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'storefront_offerings_sale_price_valid_chk'
  ) then
    alter table public.storefront_offerings
      add constraint storefront_offerings_sale_price_valid_chk
      check (
        case
          when sale_price_usd is null then true
          when price_usd is null then false
          when regexp_replace(price_usd, '[, ]', '', 'g') ~ '^[0-9]+(\.[0-9]{1,2})?$'
            then sale_price_usd > 0 and sale_price_usd < regexp_replace(price_usd, '[, ]', '', 'g')::numeric
          else false
        end
      );
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'storefront_offerings_sale_badge_type_chk'
  ) then
    alter table public.storefront_offerings
      add constraint storefront_offerings_sale_badge_type_chk
      check (sale_badge_type is null or sale_badge_type in ('percent', 'amount'));
  end if;
end $$;

commit;
