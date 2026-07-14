-- Team Work Planner — initial schema, RLS, storage policies

create extension if not exists "pgcrypto";

-- ===========================================================================
-- TABLES
-- ===========================================================================

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique references auth.users (id) on delete set null,
  display_name text not null,
  first_name text,
  last_name text,
  job_title text,
  department text,
  avatar_url text,
  email text,
  telegram text,
  timezone text not null default 'Europe/Moscow',
  note text,
  role text not null default 'member'
    check (role in ('owner', 'admin', 'member')),
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists profiles_auth_user_id_idx
  on public.profiles (auth_user_id);

create index if not exists profiles_is_active_idx
  on public.profiles (is_active);

create index if not exists profiles_department_idx
  on public.profiles (department);

create index if not exists profiles_display_name_idx
  on public.profiles (display_name);

-- ---------------------------------------------------------------------------
-- availability_slots
-- ---------------------------------------------------------------------------
create table if not exists public.availability_slots (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null
    references public.profiles (id) on delete cascade,
  weekday integer not null
    check (weekday between 0 and 6),
  start_time time not null,
  end_time time not null,
  max_hours numeric(5, 2),
  note text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  check (end_time > start_time)
);

create index if not exists availability_slots_profile_id_idx
  on public.availability_slots (profile_id);

create index if not exists availability_slots_weekday_idx
  on public.availability_slots (weekday);

-- ---------------------------------------------------------------------------
-- tasks
-- ---------------------------------------------------------------------------
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  department text,
  status text not null default 'new'
    check (
      status in (
        'new',
        'planned',
        'in_progress',
        'review',
        'done',
        'deferred',
        'cancelled'
      )
    ),
  priority text not null default 'normal'
    check (
      priority in (
        'low',
        'normal',
        'high',
        'urgent'
      )
    ),
  estimated_hours numeric(6, 2),
  created_by uuid
    references public.profiles (id) on delete set null,
  start_date date,
  due_date date,
  scheduled_date date,
  scheduled_start time,
  scheduled_end time,
  links jsonb not null default '[]'::jsonb,
  materials text,
  completed_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  check (
    scheduled_start is null
    or scheduled_end is null
    or scheduled_end > scheduled_start
  )
);

create index if not exists tasks_status_idx
  on public.tasks (status);

create index if not exists tasks_priority_idx
  on public.tasks (priority);

create index if not exists tasks_due_date_idx
  on public.tasks (due_date);

create index if not exists tasks_scheduled_date_idx
  on public.tasks (scheduled_date);

create index if not exists tasks_department_idx
  on public.tasks (department);

create index if not exists tasks_created_by_idx
  on public.tasks (created_by);

-- ---------------------------------------------------------------------------
-- task_assignees
-- ---------------------------------------------------------------------------
create table if not exists public.task_assignees (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null
    references public.tasks (id) on delete cascade,
  profile_id uuid not null
    references public.profiles (id) on delete cascade,
  assigned_at timestamptz not null default timezone('utc', now()),
  unique (task_id, profile_id)
);

create index if not exists task_assignees_task_id_idx
  on public.task_assignees (task_id);

create index if not exists task_assignees_profile_id_idx
  on public.task_assignees (profile_id);

-- ---------------------------------------------------------------------------
-- task_comments
-- ---------------------------------------------------------------------------
create table if not exists public.task_comments (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null
    references public.tasks (id) on delete cascade,
  author_id uuid not null
    references public.profiles (id) on delete cascade,
  content text not null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists task_comments_task_id_idx
  on public.task_comments (task_id);

create index if not exists task_comments_author_id_idx
  on public.task_comments (author_id);

-- ---------------------------------------------------------------------------
-- notifications
-- ---------------------------------------------------------------------------
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null
    references public.profiles (id) on delete cascade,
  type text not null,
  title text not null,
  message text not null,
  related_task_id uuid
    references public.tasks (id) on delete set null,
  is_read boolean not null default false,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists notifications_profile_id_idx
  on public.notifications (profile_id);

create index if not exists notifications_is_read_idx
  on public.notifications (is_read);

create index if not exists notifications_created_at_idx
  on public.notifications (created_at desc);

-- ---------------------------------------------------------------------------
-- activity_log
-- ---------------------------------------------------------------------------
create table if not exists public.activity_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid
    references public.profiles (id) on delete set null,
  entity_type text not null,
  entity_id uuid not null,
  action text not null,
  changes jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists activity_log_entity_idx
  on public.activity_log (entity_type, entity_id);

create index if not exists activity_log_created_at_idx
  on public.activity_log (created_at desc);

-- ===========================================================================
-- HELPER FUNCTIONS
-- ===========================================================================

-- ---------------------------------------------------------------------------
-- updated_at helper
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Current authenticated user's profile
-- ---------------------------------------------------------------------------
create or replace function public.current_profile_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select id
  from public.profiles
  where auth_user_id = auth.uid()
  limit 1;
$$;

create or replace function public.current_profile_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role
  from public.profiles
  where auth_user_id = auth.uid()
  limit 1;
$$;

create or replace function public.is_admin_or_owner()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    public.current_profile_role() in ('owner', 'admin'),
    false
  );
$$;

-- ---------------------------------------------------------------------------
-- Protect role and account linkage
-- ---------------------------------------------------------------------------
create or replace function public.prevent_self_role_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin_or_owner() then
    if new.role is distinct from old.role then
      raise exception 'Cannot change own role';
    end if;

    if new.is_active is distinct from old.is_active then
      raise exception 'Cannot change own active status';
    end if;

    if new.auth_user_id is distinct from old.auth_user_id
       and old.auth_user_id is not null then
      raise exception 'Cannot change linked auth user';
    end if;
  end if;

  return new;
end;
$$;

-- ===========================================================================
-- TRIGGERS
-- ===========================================================================

drop trigger if exists profiles_set_updated_at
  on public.profiles;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row
  execute function public.set_updated_at();

drop trigger if exists profiles_prevent_role_escalation
  on public.profiles;

create trigger profiles_prevent_role_escalation
  before update on public.profiles
  for each row
  execute function public.prevent_self_role_escalation();

drop trigger if exists availability_slots_set_updated_at
  on public.availability_slots;

create trigger availability_slots_set_updated_at
  before update on public.availability_slots
  for each row
  execute function public.set_updated_at();

drop trigger if exists tasks_set_updated_at
  on public.tasks;

create trigger tasks_set_updated_at
  before update on public.tasks
  for each row
  execute function public.set_updated_at();

drop trigger if exists task_comments_set_updated_at
  on public.task_comments;

create trigger task_comments_set_updated_at
  before update on public.task_comments
  for each row
  execute function public.set_updated_at();

-- ===========================================================================
-- ROW LEVEL SECURITY
-- ===========================================================================

alter table public.profiles enable row level security;
alter table public.availability_slots enable row level security;
alter table public.tasks enable row level security;
alter table public.task_assignees enable row level security;
alter table public.task_comments enable row level security;
alter table public.notifications enable row level security;
alter table public.activity_log enable row level security;

-- ---------------------------------------------------------------------------
-- profiles policies
-- ---------------------------------------------------------------------------
drop policy if exists "Authenticated users can read active profiles"
  on public.profiles;

create policy "Authenticated users can read active profiles"
  on public.profiles
  for select
  to authenticated
  using (
    is_active = true
    or id = public.current_profile_id()
    or public.is_admin_or_owner()
  );

drop policy if exists "Users can update own profile"
  on public.profiles;

create policy "Users can update own profile"
  on public.profiles
  for update
  to authenticated
  using (
    id = public.current_profile_id()
    or public.is_admin_or_owner()
  )
  with check (
    id = public.current_profile_id()
    or public.is_admin_or_owner()
  );

drop policy if exists "Admins can insert profiles"
  on public.profiles;

create policy "Admins can insert profiles"
  on public.profiles
  for insert
  to authenticated
  with check (
    public.is_admin_or_owner()
  );

drop policy if exists "Admins can delete profiles"
  on public.profiles;

create policy "Admins can delete profiles"
  on public.profiles
  for delete
  to authenticated
  using (
    public.is_admin_or_owner()
  );

-- ---------------------------------------------------------------------------
-- availability policies
-- ---------------------------------------------------------------------------
drop policy if exists "Authenticated users can read availability"
  on public.availability_slots;

create policy "Authenticated users can read availability"
  on public.availability_slots
  for select
  to authenticated
  using (true);

drop policy if exists "Users manage own availability"
  on public.availability_slots;

create policy "Users manage own availability"
  on public.availability_slots
  for insert
  to authenticated
  with check (
    profile_id = public.current_profile_id()
    or public.is_admin_or_owner()
  );

drop policy if exists "Users update own availability"
  on public.availability_slots;

create policy "Users update own availability"
  on public.availability_slots
  for update
  to authenticated
  using (
    profile_id = public.current_profile_id()
    or public.is_admin_or_owner()
  )
  with check (
    profile_id = public.current_profile_id()
    or public.is_admin_or_owner()
  );

drop policy if exists "Users delete own availability"
  on public.availability_slots;

create policy "Users delete own availability"
  on public.availability_slots
  for delete
  to authenticated
  using (
    profile_id = public.current_profile_id()
    or public.is_admin_or_owner()
  );

-- ---------------------------------------------------------------------------
-- tasks policies
-- ---------------------------------------------------------------------------
drop policy if exists "Authenticated users can read tasks"
  on public.tasks;

create policy "Authenticated users can read tasks"
  on public.tasks
  for select
  to authenticated
  using (true);

drop policy if exists "Authenticated users can insert tasks"
  on public.tasks;

create policy "Authenticated users can insert tasks"
  on public.tasks
  for insert
  to authenticated
  with check (
    created_by = public.current_profile_id()
    or public.is_admin_or_owner()
  );

drop policy if exists "Admins, creators or assignees can update tasks"
  on public.tasks;

create policy "Admins, creators or assignees can update tasks"
  on public.tasks
  for update
  to authenticated
  using (
    public.is_admin_or_owner()
    or created_by = public.current_profile_id()
    or exists (
      select 1
      from public.task_assignees ta
      where ta.task_id = tasks.id
        and ta.profile_id = public.current_profile_id()
    )
  )
  with check (
    public.is_admin_or_owner()
    or created_by = public.current_profile_id()
    or exists (
      select 1
      from public.task_assignees ta
      where ta.task_id = tasks.id
        and ta.profile_id = public.current_profile_id()
    )
  );

drop policy if exists "Admins or creators can delete tasks"
  on public.tasks;

create policy "Admins or creators can delete tasks"
  on public.tasks
  for delete
  to authenticated
  using (
    public.is_admin_or_owner()
    or created_by = public.current_profile_id()
  );

-- ---------------------------------------------------------------------------
-- task_assignees policies
-- ---------------------------------------------------------------------------
drop policy if exists "Authenticated users can read assignees"
  on public.task_assignees;

create policy "Authenticated users can read assignees"
  on public.task_assignees
  for select
  to authenticated
  using (true);

drop policy if exists "Creators and admins manage assignees"
  on public.task_assignees;

create policy "Creators and admins manage assignees"
  on public.task_assignees
  for insert
  to authenticated
  with check (
    public.is_admin_or_owner()
    or exists (
      select 1
      from public.tasks t
      where t.id = task_id
        and t.created_by = public.current_profile_id()
    )
  );

drop policy if exists "Creators and admins update assignees"
  on public.task_assignees;

create policy "Creators and admins update assignees"
  on public.task_assignees
  for update
  to authenticated
  using (
    public.is_admin_or_owner()
    or exists (
      select 1
      from public.tasks t
      where t.id = task_id
        and t.created_by = public.current_profile_id()
    )
  )
  with check (
    public.is_admin_or_owner()
    or exists (
      select 1
      from public.tasks t
      where t.id = task_id
        and t.created_by = public.current_profile_id()
    )
  );

drop policy if exists "Creators and admins delete assignees"
  on public.task_assignees;

create policy "Creators and admins delete assignees"
  on public.task_assignees
  for delete
  to authenticated
  using (
    public.is_admin_or_owner()
    or exists (
      select 1
      from public.tasks t
      where t.id = task_id
        and t.created_by = public.current_profile_id()
    )
  );

-- ---------------------------------------------------------------------------
-- task_comments policies
-- ---------------------------------------------------------------------------
drop policy if exists "Authenticated users can read comments"
  on public.task_comments;

create policy "Authenticated users can read comments"
  on public.task_comments
  for select
  to authenticated
  using (true);

drop policy if exists "Authenticated users can insert comments"
  on public.task_comments;

create policy "Authenticated users can insert comments"
  on public.task_comments
  for insert
  to authenticated
  with check (
    author_id = public.current_profile_id()
  );

drop policy if exists "Authors or admins can update comments"
  on public.task_comments;

create policy "Authors or admins can update comments"
  on public.task_comments
  for update
  to authenticated
  using (
    author_id = public.current_profile_id()
    or public.is_admin_or_owner()
  )
  with check (
    author_id = public.current_profile_id()
    or public.is_admin_or_owner()
  );

drop policy if exists "Authors or admins can delete comments"
  on public.task_comments;

create policy "Authors or admins can delete comments"
  on public.task_comments
  for delete
  to authenticated
  using (
    author_id = public.current_profile_id()
    or public.is_admin_or_owner()
  );

-- ---------------------------------------------------------------------------
-- notifications policies
-- ---------------------------------------------------------------------------
drop policy if exists "Users read own notifications"
  on public.notifications;

create policy "Users read own notifications"
  on public.notifications
  for select
  to authenticated
  using (
    profile_id = public.current_profile_id()
  );

drop policy if exists "Users update own notifications"
  on public.notifications;

create policy "Users update own notifications"
  on public.notifications
  for update
  to authenticated
  using (
    profile_id = public.current_profile_id()
  )
  with check (
    profile_id = public.current_profile_id()
  );

drop policy if exists "Admins or system insert notifications"
  on public.notifications;

create policy "Admins or system insert notifications"
  on public.notifications
  for insert
  to authenticated
  with check (
    public.is_admin_or_owner()
    or profile_id = public.current_profile_id()
  );

-- ---------------------------------------------------------------------------
-- activity_log policies
-- ---------------------------------------------------------------------------
drop policy if exists "Authenticated users can read activity"
  on public.activity_log;

create policy "Authenticated users can read activity"
  on public.activity_log
  for select
  to authenticated
  using (true);

drop policy if exists "Authenticated users can insert activity"
  on public.activity_log;

create policy "Authenticated users can insert activity"
  on public.activity_log
  for insert
  to authenticated
  with check (
    actor_id = public.current_profile_id()
    or public.is_admin_or_owner()
  );

-- ===========================================================================
-- STORAGE: avatars bucket
-- ===========================================================================

insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'avatars',
  'avatars',
  true,
  2097152,
  array[
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif'
  ]
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Avatar images are publicly readable"
  on storage.objects;

create policy "Avatar images are publicly readable"
  on storage.objects
  for select
  to public
  using (
    bucket_id = 'avatars'
  );

drop policy if exists "Users upload own avatar"
  on storage.objects;

create policy "Users upload own avatar"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] =
      public.current_profile_id()::text
  );

drop policy if exists "Users update own avatar"
  on storage.objects;

create policy "Users update own avatar"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] =
      public.current_profile_id()::text
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] =
      public.current_profile_id()::text
  );

drop policy if exists "Users delete own avatar"
  on storage.objects;

create policy "Users delete own avatar"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] =
      public.current_profile_id()::text
  );
