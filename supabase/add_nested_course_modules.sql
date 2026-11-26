begin;

alter table public.storefront_course_modules
  add column if not exists parent_module_id uuid
  references public.storefront_course_modules(id)
  on delete set null;

create index if not exists storefront_course_modules_parent_sort_idx
  on public.storefront_course_modules (course_id, parent_module_id, sort_order);

commit;