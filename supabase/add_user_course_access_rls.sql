-- Allow signed-in users to see their own course purchase history in My Courses.

begin;

alter table public.storefront_courses enable row level security;
alter table public.storefront_course_access enable row level security;

drop policy if exists "Users read own course access" on public.storefront_course_access;
create policy "Users read own course access"
  on public.storefront_course_access
  for select
  to authenticated
  using (
    (
      user_id = auth.uid()
      or lower(btrim(customer_email)) = lower(btrim(auth.jwt() ->> 'email'))
    )
  );

drop policy if exists "Users read purchased active courses" on public.storefront_courses;
drop policy if exists "Users read purchased courses" on public.storefront_courses;
create policy "Users read purchased courses"
  on public.storefront_courses
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.storefront_course_access access
      where access.course_id = storefront_courses.id
        and (
          access.user_id = auth.uid()
          or lower(btrim(access.customer_email)) = lower(btrim(auth.jwt() ->> 'email'))
        )
    )
  );

commit;
