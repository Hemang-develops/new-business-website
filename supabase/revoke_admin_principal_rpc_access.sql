-- Run after professionalize_storefront_schema_phase2.sql.
-- Admin principals must be provisioned by a trusted SQL operator.
begin;

revoke execute on function public.sync_storefront_admin_principals_from_legacy() from public, anon, authenticated, service_role;
revoke execute on function public.add_storefront_admin_principal(text) from public, anon, authenticated, service_role;

do $$
begin
  if has_function_privilege('anon', 'public.sync_storefront_admin_principals_from_legacy()', 'execute')
    or has_function_privilege('authenticated', 'public.sync_storefront_admin_principals_from_legacy()', 'execute')
    or has_function_privilege('service_role', 'public.sync_storefront_admin_principals_from_legacy()', 'execute')
    or has_function_privilege('anon', 'public.add_storefront_admin_principal(text)', 'execute')
    or has_function_privilege('authenticated', 'public.add_storefront_admin_principal(text)', 'execute')
    or has_function_privilege('service_role', 'public.add_storefront_admin_principal(text)', 'execute') then
    raise exception 'Admin principal RPCs remain executable by an API role';
  end if;
end;
$$;

commit;
