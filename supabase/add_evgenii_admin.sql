-- Добавить администратора Evgenii (безопасный INSERT, без DELETE)
-- Выполнить вручную в Supabase → SQL Editor
-- Не трогает существующих людей, задачи и расписание

insert into public.profiles (
  id,
  display_name,
  first_name,
  last_name,
  job_title,
  department,
  timezone,
  role,
  email,
  note,
  is_active
) values (
  '11111111-1111-4111-8111-111111111114',
  'Evgenii',
  'Evgenii',
  null,
  null,
  null,
  'Europe/Moscow',
  'admin',
  null,
  null,
  true
)
on conflict (id) do update set
  display_name = excluded.display_name,
  first_name = excluded.first_name,
  role = 'admin',
  is_active = true;
