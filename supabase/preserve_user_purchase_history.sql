-- Keep cancelled/revoked bookings and course access visible in each user's history.
-- Active course lesson access remains governed by the existing lesson policies.

begin;

drop policy if exists "Users read own booking access" on public.storefront_booking_access;
create policy "Users read own booking access"
  on public.storefront_booking_access
  for select
  to authenticated
  using (
    user_id = auth.uid()
    or lower(btrim(customer_email)) = lower(btrim(auth.jwt() ->> 'email'))
  );

drop policy if exists "Users read own course access" on public.storefront_course_access;
create policy "Users read own course access"
  on public.storefront_course_access
  for select
  to authenticated
  using (
    user_id = auth.uid()
    or lower(btrim(customer_email)) = lower(btrim(auth.jwt() ->> 'email'))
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
