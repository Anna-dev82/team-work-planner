-- Seed: 13 team members with fixed UUIDs (names are not unique identifiers)

insert into public.profiles (
  id, display_name, first_name, last_name, job_title, department,
  timezone, role, email, note, is_active
) values
  (
    '11111111-1111-4111-8111-111111111101',
    'Анна Емельянова', 'Анна', 'Емельянова',
    'Вайб-кодер', 'Engineering', 'Europe/Moscow', 'owner',
    null, 'Owner команды', true
  ),
  (
    '11111111-1111-4111-8111-111111111102',
    'Алексей Ханипов', 'Алексей', 'Ханипов',
    'Разработка', 'Engineering', 'Europe/Moscow', 'admin',
    null, null, true
  ),
  (
    '11111111-1111-4111-8111-111111111103',
    'Астафьев Алексей', 'Алексей', 'Астафьев',
    'Разработка', 'Engineering', 'Europe/Moscow', 'member',
    null, null, true
  ),
  (
    '11111111-1111-4111-8111-111111111104',
    'Виктор', 'Виктор', null,
    'Дизайн', 'Design', 'Europe/Moscow', 'member',
    null, null, true
  ),
  (
    '11111111-1111-4111-8111-111111111105',
    'Алексей', 'Алексей', null,
    'Контент', 'Content', 'Europe/Moscow', 'member',
    null, null, true
  ),
  (
    '11111111-1111-4111-8111-111111111106',
    'Alex J', 'Alex', 'J',
    'Продукт', 'Product', 'Europe/Berlin', 'member',
    null, null, true
  ),
  (
    '11111111-1111-4111-8111-111111111107',
    'Лилия', 'Лилия', null,
    'Маркетинг', 'Marketing', 'Europe/Moscow', 'member',
    null, null, true
  ),
  (
    '11111111-1111-4111-8111-111111111108',
    'Mike Grigorev', 'Mike', 'Grigorev',
    'Разработка', 'Engineering', 'Europe/Moscow', 'member',
    null, null, true
  ),
  (
    '11111111-1111-4111-8111-111111111109',
    'Sergey Tsygankov', 'Sergey', 'Tsygankov',
    'Аналитика', 'Analytics', 'Europe/Moscow', 'member',
    null, null, true
  ),
  (
    '11111111-1111-4111-8111-111111111110',
    'Nikita Klotsman', 'Nikita', 'Klotsman',
    'Разработка', 'Engineering', 'Europe/Moscow', 'member',
    null, null, true
  ),
  (
    '11111111-1111-4111-8111-111111111111',
    'Ш.А.', null, null,
    'Поддержка', 'Support', 'Europe/Moscow', 'member',
    null, null, true
  ),
  (
    '11111111-1111-4111-8111-111111111112',
    'Yulia', 'Yulia', null,
    'HR', 'People', 'Europe/Moscow', 'member',
    null, null, true
  ),
  (
    '11111111-1111-4111-8111-111111111113',
    'Eugene', 'Eugene', null,
    'Разработка', 'Engineering', 'Europe/Moscow', 'admin',
    null, 'Владелец чата команды', true
  )
on conflict (id) do nothing;

-- Default weekday availability examples (0 = Monday … 6 = Sunday)
insert into public.availability_slots (profile_id, weekday, start_time, end_time, max_hours, note)
select p.id, s.weekday, s.start_time::time, s.end_time::time, s.max_hours, s.note
from public.profiles p
cross join lateral (
  values
    (0, '18:00', '22:00', 4::numeric, 'Вечернее окно'),
    (2, '10:00', '13:00', 3::numeric, null),
    (2, '18:00', '20:00', 2::numeric, null),
    (4, '09:00', '13:00', 4::numeric, null)
) as s(weekday, start_time, end_time, max_hours, note)
where p.id in (
  '11111111-1111-4111-8111-111111111101',
  '11111111-1111-4111-8111-111111111102',
  '11111111-1111-4111-8111-111111111103',
  '11111111-1111-4111-8111-111111111104',
  '11111111-1111-4111-8111-111111111105',
  '11111111-1111-4111-8111-111111111106',
  '11111111-1111-4111-8111-111111111107',
  '11111111-1111-4111-8111-111111111108',
  '11111111-1111-4111-8111-111111111109',
  '11111111-1111-4111-8111-111111111110',
  '11111111-1111-4111-8111-111111111111',
  '11111111-1111-4111-8111-111111111112',
  '11111111-1111-4111-8111-111111111113'
);
