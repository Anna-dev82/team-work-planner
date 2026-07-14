-- Team Work Planner — public (anon) access without Supabase Auth
-- Keeps RLS enabled; adds policies for role `anon`.
-- Does not change table structure or seed data.

-- ---------------------------------------------------------------------------
-- Table grants for anon
-- ---------------------------------------------------------------------------
grant usage on schema public to anon;

grant select on table public.profiles to anon;

grant select, insert, update, delete on table public.availability_slots to anon;
grant select, insert, update, delete on table public.tasks to anon;
grant select, insert, update, delete on table public.task_assignees to anon;
grant select, insert, update, delete on table public.task_comments to anon;
grant select, insert, update, delete on table public.notifications to anon;
grant select, insert on table public.activity_log to anon;

-- ---------------------------------------------------------------------------
-- Allow role/profile updates without auth.uid() (app uses header user switcher)
-- ---------------------------------------------------------------------------
create or replace function public.prevent_self_role_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Open / anon mode: no JWT → skip auth-based checks (RLS still applies)
  if auth.uid() is null then
    return new;
  end if;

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

-- ---------------------------------------------------------------------------
-- profiles (anon): select
-- ---------------------------------------------------------------------------
drop policy if exists "Anon can read profiles"
  on public.profiles;

create policy "Anon can read profiles"
  on public.profiles
  for select
  to anon
  using (true);

-- Profile edits from the app (selected user in header) also need update.
-- Required so «Профиль» / назначение admin работают без Auth.
drop policy if exists "Anon can update profiles"
  on public.profiles;

create policy "Anon can update profiles"
  on public.profiles
  for update
  to anon
  using (true)
  with check (true);

grant update on table public.profiles to anon;

-- ---------------------------------------------------------------------------
-- availability_slots (anon): select, insert, update, delete
-- ---------------------------------------------------------------------------
drop policy if exists "Anon can read availability"
  on public.availability_slots;
drop policy if exists "Anon can insert availability"
  on public.availability_slots;
drop policy if exists "Anon can update availability"
  on public.availability_slots;
drop policy if exists "Anon can delete availability"
  on public.availability_slots;

create policy "Anon can read availability"
  on public.availability_slots for select to anon using (true);

create policy "Anon can insert availability"
  on public.availability_slots for insert to anon with check (true);

create policy "Anon can update availability"
  on public.availability_slots for update to anon using (true) with check (true);

create policy "Anon can delete availability"
  on public.availability_slots for delete to anon using (true);

-- ---------------------------------------------------------------------------
-- tasks (anon): select, insert, update, delete
-- ---------------------------------------------------------------------------
drop policy if exists "Anon can read tasks"
  on public.tasks;
drop policy if exists "Anon can insert tasks"
  on public.tasks;
drop policy if exists "Anon can update tasks"
  on public.tasks;
drop policy if exists "Anon can delete tasks"
  on public.tasks;

create policy "Anon can read tasks"
  on public.tasks for select to anon using (true);

create policy "Anon can insert tasks"
  on public.tasks for insert to anon with check (true);

create policy "Anon can update tasks"
  on public.tasks for update to anon using (true) with check (true);

create policy "Anon can delete tasks"
  on public.tasks for delete to anon using (true);

-- ---------------------------------------------------------------------------
-- task_assignees (anon): select, insert, update, delete
-- ---------------------------------------------------------------------------
drop policy if exists "Anon can read assignees"
  on public.task_assignees;
drop policy if exists "Anon can insert assignees"
  on public.task_assignees;
drop policy if exists "Anon can update assignees"
  on public.task_assignees;
drop policy if exists "Anon can delete assignees"
  on public.task_assignees;

create policy "Anon can read assignees"
  on public.task_assignees for select to anon using (true);

create policy "Anon can insert assignees"
  on public.task_assignees for insert to anon with check (true);

create policy "Anon can update assignees"
  on public.task_assignees for update to anon using (true) with check (true);

create policy "Anon can delete assignees"
  on public.task_assignees for delete to anon using (true);

-- ---------------------------------------------------------------------------
-- task_comments (anon): select, insert, update, delete
-- ---------------------------------------------------------------------------
drop policy if exists "Anon can read comments"
  on public.task_comments;
drop policy if exists "Anon can insert comments"
  on public.task_comments;
drop policy if exists "Anon can update comments"
  on public.task_comments;
drop policy if exists "Anon can delete comments"
  on public.task_comments;

create policy "Anon can read comments"
  on public.task_comments for select to anon using (true);

create policy "Anon can insert comments"
  on public.task_comments for insert to anon with check (true);

create policy "Anon can update comments"
  on public.task_comments for update to anon using (true) with check (true);

create policy "Anon can delete comments"
  on public.task_comments for delete to anon using (true);

-- ---------------------------------------------------------------------------
-- notifications (anon): select, insert, update, delete
-- ---------------------------------------------------------------------------
drop policy if exists "Anon can read notifications"
  on public.notifications;
drop policy if exists "Anon can insert notifications"
  on public.notifications;
drop policy if exists "Anon can update notifications"
  on public.notifications;
drop policy if exists "Anon can delete notifications"
  on public.notifications;

create policy "Anon can read notifications"
  on public.notifications for select to anon using (true);

create policy "Anon can insert notifications"
  on public.notifications for insert to anon with check (true);

create policy "Anon can update notifications"
  on public.notifications for update to anon using (true) with check (true);

create policy "Anon can delete notifications"
  on public.notifications for delete to anon using (true);

-- ---------------------------------------------------------------------------
-- activity_log (anon): select, insert
-- ---------------------------------------------------------------------------
drop policy if exists "Anon can read activity"
  on public.activity_log;
drop policy if exists "Anon can insert activity"
  on public.activity_log;

create policy "Anon can read activity"
  on public.activity_log for select to anon using (true);

create policy "Anon can insert activity"
  on public.activity_log for insert to anon with check (true);
