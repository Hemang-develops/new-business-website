create or replace function public.claim_free_offering(
  target_offering_id text,
  claimant_email text,
  claimant_name text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  offering_record record;
  purchase_id uuid;
  clean_email text := lower(btrim(claimant_email));
  free_payment_id text;
  course_record record;
  new_access_token text;
  target_access_url text;
  calculated_expiry timestamptz;
begin
  if clean_email is null or clean_email = '' or clean_email !~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$' then
    return jsonb_build_object('success', false, 'error', 'Please provide a valid email address.');
  end if;

  select * into offering_record
  from public.storefront_offerings
  where id = target_offering_id and is_active = true;

  if not found then
    return jsonb_build_object('success', false, 'error', 'Product not found or currently inactive.');
  end if;
  if nullif(btrim(offering_record.external_url), '') is not null then
    return jsonb_build_object('success', false, 'error', 'This product redirects to an external site.');
  end if;
  if offering_record.price_usd is not null and btrim(offering_record.price_usd) not in ('', '0') then
    return jsonb_build_object('success', false, 'error', 'This is a paid product and requires checkout.');
  end if;
  if offering_record.fulfillment_mode is distinct from 'digital' then
    return jsonb_build_object('success', false, 'error', 'Free claims are available for digital products only.');
  end if;
  if offering_record.digital_delivery_type = 'download' and nullif(btrim(offering_record.delivery_url), '') is null then
    return jsonb_build_object('success', false, 'error', 'This download is not ready yet.');
  end if;
  if coalesce(offering_record.digital_delivery_type, '') not in ('download', 'course') then
    return jsonb_build_object('success', false, 'error', 'This digital product is not configured for free claims.');
  end if;

  if offering_record.digital_delivery_type = 'course' then
    select * into course_record
    from public.storefront_courses
    where offering_id = offering_record.id and is_active = true
    limit 1;
    if not found then
      return jsonb_build_object('success', false, 'error', 'This course is not ready yet.');
    end if;
  end if;

  free_payment_id := 'free_' || target_offering_id || '_' || substr(md5(clean_email), 1, 12);
  if offering_record.access_expiry_days is not null and offering_record.access_expiry_days > 0 then
    calculated_expiry := now() + (offering_record.access_expiry_days || ' days')::interval;
  end if;

  insert into public.storefront_purchases (
    offering_id, customer_email, customer_name, payment_provider, payment_id,
    amount, currency, fulfillment_mode, fulfillment_version, status,
    delivery_status, delivery_url, expires_at
  ) values (
    offering_record.id, clean_email, claimant_name, 'free', free_payment_id,
    0, 'USD', offering_record.fulfillment_mode,
    coalesce(offering_record.fulfillment_version, 1), 'paid',
    case when offering_record.digital_delivery_type = 'download' then 'delivered' else 'pending' end,
    offering_record.delivery_url, calculated_expiry
  )
  on conflict (payment_provider, payment_id) do update
    set updated_at = now()
  returning id into purchase_id;

  if offering_record.digital_delivery_type = 'course' then
    new_access_token := encode(gen_random_bytes(24), 'hex');
    target_access_url := '/courses/' || course_record.id || '?token=' || new_access_token;

    insert into public.storefront_course_access (
      course_id, offering_id, customer_email, access_token, access_url,
      payment_provider, payment_id, expires_at
    ) values (
      course_record.id, offering_record.id, clean_email, new_access_token,
      target_access_url, 'free', free_payment_id, calculated_expiry
    )
    on conflict do nothing;

    select access_url into target_access_url
    from public.storefront_course_access
    where payment_provider = 'free' and payment_id = free_payment_id
    limit 1;
  end if;

  return jsonb_build_object(
    'success', true,
    'purchase_id', purchase_id,
    'delivery_url', offering_record.delivery_url,
    'access_url', target_access_url,
    'fulfillment_mode', offering_record.fulfillment_mode,
    'digital_delivery_type', offering_record.digital_delivery_type
  );
end;
$$;

grant execute on function public.claim_free_offering(text, text, text) to anon, authenticated;
