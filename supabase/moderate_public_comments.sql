begin;

alter table public.storefront_global_content
  add column if not exists comments_enabled boolean not null default true;

create or replace function public.storefront_comments_enabled()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select coalesce(
    (select comments_enabled from public.storefront_global_content where id = 1),
    true
  );
$$;

revoke all on function public.storefront_comments_enabled() from public;
grant execute on function public.storefront_comments_enabled() to anon, authenticated;

do $$
declare
  previous_default text;
begin
  select column_default
  into previous_default
  from information_schema.columns
  where table_schema = 'public'
    and table_name = 'comments'
    and column_name = 'is_visible';

  if previous_default = 'true' then
    update public.comments
    set is_visible = false
    where is_visible is distinct from false;
  end if;
end $$;

alter table public.comments
  alter column is_visible set default false;

alter table public.comments
  alter column is_visible set not null;

alter table public.comments enable row level security;
alter table public.comments_reports enable row level security;

drop policy if exists "Public read approved comments" on public.comments;
create policy "Public read approved comments"
  on public.comments
  for select
  to anon, authenticated
  using (is_visible = true and public.storefront_comments_enabled());

drop policy if exists "Authenticated users submit pending comments" on public.comments;
create policy "Authenticated users submit pending comments"
  on public.comments
  for insert
  to authenticated
  with check (
    author_id = auth.uid()
    and is_visible = false
    and public.storefront_comments_enabled()
  );

drop policy if exists "Authors edit own pending comments" on public.comments;
create policy "Authors edit own pending comments"
  on public.comments
  for update
  to authenticated
  using (author_id = auth.uid())
  with check (author_id = auth.uid() and is_visible = false);

drop policy if exists "Authors delete own comments" on public.comments;
create policy "Authors delete own comments"
  on public.comments
  for delete
  to authenticated
  using (author_id = auth.uid());

drop policy if exists "Admins manage comments" on public.comments;
create policy "Admins manage comments"
  on public.comments
  for all
  to authenticated
  using (public.is_storefront_admin())
  with check (public.is_storefront_admin());

drop policy if exists "Authenticated users report approved comments" on public.comments_reports;
create policy "Authenticated users report approved comments"
  on public.comments_reports
  for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.comments
      where comments.id = comments_reports.comment_id
        and comments.is_visible = true
        and public.storefront_comments_enabled()
    )
  );

drop policy if exists "Admins manage comment reports" on public.comments_reports;
create policy "Admins manage comment reports"
  on public.comments_reports
  for all
  to authenticated
  using (public.is_storefront_admin())
  with check (public.is_storefront_admin());

revoke all on public.comments from anon, authenticated;
grant select on public.comments to anon, authenticated;
grant insert (page_type, page_id, module_id, parent_id, author_id, author_name, content, image_url, image_alt, is_visible)
  on public.comments to authenticated;
grant update (content, is_visible) on public.comments to authenticated;
grant delete on public.comments to authenticated;

revoke all on public.comments_reports from anon, authenticated;
grant insert (comment_id, reason) on public.comments_reports to authenticated;
grant select, update, delete on public.comments_reports to authenticated;

commit;