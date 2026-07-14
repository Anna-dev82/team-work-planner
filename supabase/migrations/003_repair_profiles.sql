-- Optional repair: ensure 13 seed profiles exist + anon can read them
-- Safe to re-run after 001_init + 002_public_access

-- Re-apply anon read (idempotent)
drop policy if exists "Anon can read profiles" on public.profiles;
create policy "Anon can read profiles"
  on public.profiles for select to anon using (true);

grant select on table public.profiles to anon;

-- Seed participants by name (same UUIDs as seed.sql) — upsert by id
insert into public.profiles (
  id, display_name, first_name, last_name, job_title, department,
  timezone, role, email, note, is_active
) values
  ('11111111-1111-4111-8111-111111111101', 'Анна Емельянова', 'Анна', 'Емельянова', 'Вайб-кодер', 'Engineering', 'Europe/Moscow', 'owner', null, 'Owner команды', true),
  ('11111111-1111-4111-8111-111111111102', 'Алексей Ханипов', 'Алексей', 'Ханипов', 'Разработка', 'Engineering', 'Europe/Moscow', 'admin', null, null, true),
  ('11111111-1111-4111-8111-111111111103', 'Астафьев Алексей', 'Алексей', 'Астафьев', 'Разработка', 'Engineering', 'Europe/Moscow', 'member', null, null, true),
  ('11111111-1111-4111-8111-111111111104', 'Виктор', 'Виктор', null, 'Дизайн', 'Design', 'Europe/Moscow', 'member', null, null, true),
  ('11111111-1111-4111-8111-111111111105', 'Алексей', 'Алексей', null, 'Контент', 'Content', 'Europe/Moscow', 'member', null, null, true),
  ('11111111-1111-4111-8111-111111111106', 'Alex J', 'Alex', 'J', 'Продукт', 'Product', 'Europe/Berlin', 'member', null, null, true),
  ('11111111-1111-4111-8111-111111111107', 'Лилия', 'Лилия', null, 'Маркетинг', 'Marketing', 'Europe/Moscow', 'member', null, null, true),
  ('11111111-1111-4111-8111-111111111108', 'Mike Grigorev', 'Mike', 'Grigorev', 'Разработка', 'Engineering', 'Europe/Moscow', 'member', null, null, true),
  ('11111111-1111-4111-8111-111111111109', 'Sergey Tsygankov', 'Sergey', 'Tsygankov', 'Аналитика', 'Analytics', 'Europe/Moscow', 'member', null, null, true),
  ('11111111-1111-4111-8111-111111111110', 'Nikita Klotsman', 'Nikita', 'Klotsman', 'Разработка', 'Engineering', 'Europe/Moscow', 'member', null, null, true),
  ('11111111-1111-4111-8111-111111111111', 'Ш.А.', null, null, 'Поддержка', 'Support', 'Europe/Moscow', 'member', null, null, true),
  ('11111111-1111-4111-8111-111111111112', 'Yulia', 'Yulia', null, 'HR', 'People', 'Europe/Moscow', 'member', null, null, true),
  ('11111111-1111-4111-8111-111111111113', 'Eugene', 'Eugene', null, 'Разработка', 'Engineering', 'Europe/Moscow', 'admin', null, 'Владелец чата команды', true)
on conflict (id) do update set
  display_name = excluded.display_name,
  first_name = excluded.first_name,
  last_name = excluded.last_name,
  job_title = excluded.job_title,
  department = excluded.department,
  role = excluded.role,
  note = excluded.note,
  is_active = true;
