begin;

create table if not exists public.contact_submission_rate_limits (
  ip_hash text primary key check (ip_hash ~ '^[a-f0-9]{64}$'),
  window_started_at timestamptz not null,
  request_count integer not null check (request_count between 1 and 6)
);

create index if not exists contact_submission_rate_limits_window_idx
  on public.contact_submission_rate_limits (window_started_at);

alter table public.contact_submission_rate_limits enable row level security;
revoke all on table public.contact_submission_rate_limits from public, anon, authenticated;

create or replace function public.consume_contact_submission(p_ip_hash text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  request_count integer;
begin
  if p_ip_hash is null or p_ip_hash !~ '^[a-f0-9]{64}$' then
    raise exception 'Invalid contact rate limit key';
  end if;

  delete from public.contact_submission_rate_limits
  where window_started_at < now() - interval '24 hours';

  insert into public.contact_submission_rate_limits (ip_hash, window_started_at, request_count)
  values (p_ip_hash, now(), 1)
  on conflict (ip_hash) do update
  set window_started_at = case
        when public.contact_submission_rate_limits.window_started_at <= now() - interval '15 minutes' then now()
        else public.contact_submission_rate_limits.window_started_at
      end,
      request_count = case
        when public.contact_submission_rate_limits.window_started_at <= now() - interval '15 minutes' then 1
        else least(public.contact_submission_rate_limits.request_count + 1, 6)
      end
  returning contact_submission_rate_limits.request_count into request_count;

  return request_count <= 5;
end;
$$;

revoke all on function public.consume_contact_submission(text) from public, anon, authenticated;
grant execute on function public.consume_contact_submission(text) to service_role;

do $$
declare
  attempt integer;
  test_ip_hash constant text := repeat('a', 64);
begin
  if has_function_privilege('anon', 'public.consume_contact_submission(text)', 'execute')
    or has_function_privilege('authenticated', 'public.consume_contact_submission(text)', 'execute')
    or not has_function_privilege('service_role', 'public.consume_contact_submission(text)', 'execute') then
    raise exception 'Contact rate limit RPC privileges are not restricted to the server';
  end if;

  for attempt in 1..5 loop
    if not public.consume_contact_submission(test_ip_hash) then
      raise exception 'Contact rate limit rejected a request before the sixth attempt';
    end if;
  end loop;
  if public.consume_contact_submission(test_ip_hash) then
    raise exception 'Contact rate limit allowed a sixth request in the same window';
  end if;

  delete from public.contact_submission_rate_limits where ip_hash = test_ip_hash;
end;
$$;

commit;
