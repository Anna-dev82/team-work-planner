# Team Work Planner

Внутренний планировщик небольшой команды (на базе React + Vite + Supabase).  
Новый проект отделён от Meeting Calendar и публикуется в собственный GitHub-репозиторий.

## Возможности

- команда из 13+ участников с уникальными UUID;
- профили, роли `owner` / `admin` / `member`;
- доступность по дням недели (несколько интервалов);
- задачи: список, доска, календарь, «мои задачи»;
- расписание день/неделя;
- нагрузка и предупреждение о перегрузке;
- внутренние уведомления;
- светлая / тёмная тема;
- демо-режим без Supabase.

## Быстрый старт (локально)

```bash
npm install
cp .env.example .env
npm run dev
```

Если `.env` пустой, откроется демо-режим (баннер в шапке). С ключами — общая база Supabase без входа.

## Переменные окружения

Файл `.env` (не коммитить):

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=your_anon_key
```

В браузере допустим только **anon key**. Service role key не использовать во frontend.

## Supabase

### 1. Создать проект

1. Создайте проект на [supabase.com](https://supabase.com).
2. Скопируйте Project URL и `anon` `public` key в `.env`.

### 2. Migration

В SQL Editor по порядку выполните:

1. `supabase/migrations/001_init.sql` — таблицы, RLS для authenticated, storage  
2. `supabase/seed.sql` — 13 участников  
3. `supabase/migrations/002_public_access.sql` — **доступ без входа для роли `anon`**

После `002` приложение работает только с anon key, без Auth.

### 3. Seed

Seed выполняется на шаге 2 (после `001_init.sql`).

### 4. Доступ без авторизации

Вход в приложение не нужен. «Кто я» выбирается в переключателе пользователей в шапке.  
Данные общие для всех по ссылке через Supabase (anon key).

### 5. Storage

Bucket `avatars` создаётся миграцией:

- публичное чтение;
- загрузка/замена/удаление только в папке своего `profile_id`;
- лимит 2 MB;
- mime: jpeg/png/webp/gif.

## Роли

| Роль | Возможности |
|------|-------------|
| owner / admin | участники, роли admin, любые задачи, общая картина |
| member | свой профиль и график, создавать задачи, удалять **свои**, менять статус назначенных |

Участник не может сам менять себе роль в UI (проверка по выбранному пользователю в шапке). Owner назначается только в seed/SQL.

## GitHub Pages

- Маршрутизация: `HashRouter` (обновление страницы не даёт 404).
- Vite `base` при сборке: `/team-work-planner/` (имя репозитория).
- Workflow: `.github/workflows/deploy-pages.yml`.

### Secrets репозитория

Settings → Secrets and variables → Actions:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

### Pages

Settings → Pages → Source: **GitHub Actions**.

После push в `main` сайт будет доступен как:

`https://<user>.github.io/team-work-planner/`

Если репозиторий называется иначе — поменяйте `base` в `vite.config.ts`.

## Скрипты

```bash
npm run dev      # локально
npm run build    # TypeScript + production build → docs/
npm run test     # vitest (доступность, нагрузка, пересечения)
npm run preview  # просмотр сборки
```

## Структура

```
src/
  components/   UI, задачи, layout
  contexts/     данные demo/live (без Auth)
  lib/          типы, availability, workload, supabase
  pages/        разделы приложения
supabase/
  migrations/   SQL schema + RLS
  seed.sql      13 участников
```

## Важно

- Не пушьте в старый `meeting-calendar`.
- Не коммитьте `.env` и service role key.
- Демо-режим явно помечен баннером и не смешивается с live-данными Supabase.
