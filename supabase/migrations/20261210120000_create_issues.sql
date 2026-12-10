-- BugBoard: bug reports and their activity history.
--
-- An issue belongs to one workspace. Any member of that workspace can read it
-- and triage it (status, priority, assignee). Only the reporter is recorded as
-- the author, and that field never changes. Every meaningful change writes a
-- row to issue_events, so the detail page can show what happened.

create table public.issues (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  title text not null,
  description text not null default '',
  status text not null default 'open',
  priority text not null default 'medium',
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  assignee_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint issues_title_length
    check (char_length(btrim(title)) between 1 and 120),
  constraint issues_description_length
    check (char_length(description) <= 5000),
  constraint issues_status
    check (status in ('open', 'in_progress', 'closed')),
  constraint issues_priority
    check (priority in ('low', 'medium', 'high'))
);

comment on table public.issues is
  'One bug report in a workspace, with a status, a priority and an owner.';

create index issues_workspace_created_idx
  on public.issues (workspace_id, created_at desc);

create index issues_assignee_idx
  on public.issues (assignee_id)
  where assignee_id is not null;

create table public.issue_events (
  id bigint generated always as identity primary key,
  issue_id uuid not null references public.issues (id) on delete cascade,
  actor_id uuid references public.profiles (id) on delete set null,
  event_type text not null,
  old_value text,
  new_value text,
  created_at timestamptz not null default now(),
  constraint issue_events_type
    check (event_type in (
      'created',
      'status_changed',
      'priority_changed',
      'assignee_changed',
      'edited'
    ))
);

comment on table public.issue_events is
  'Activity history for one issue. Written by a trigger, read by members.';

create index issue_events_issue_created_idx
  on public.issue_events (issue_id, created_at);

alter table public.issues enable row level security;
alter table public.issue_events enable row level security;

-- Issue events are written only by the trigger below, so the API gets no
-- insert, update or delete grant on them.
grant select, insert, update on table public.issues to authenticated;
grant select on table public.issue_events to authenticated;

-- Members read every issue in their own workspace.
create policy "Members can read issues"
  on public.issues
  for select
  to authenticated
  using (public.is_workspace_member(workspace_id));

-- A member reports an issue as themselves. An assignee must be in the same
-- workspace, so a bug cannot be handed to an outsider.
create policy "Members can report issues"
  on public.issues
  for insert
  to authenticated
  with check (
    public.is_workspace_member(workspace_id)
    and reporter_id = (select auth.uid())
    and (
      assignee_id is null
      or public.shares_workspace_with(assignee_id)
    )
  );

-- Triage: any member can change status, priority, assignee or the text of an
-- issue in their workspace.
create policy "Members can update issues"
  on public.issues
  for update
  to authenticated
  using (public.is_workspace_member(workspace_id))
  with check (
    public.is_workspace_member(workspace_id)
    and (
      assignee_id is null
      or public.shares_workspace_with(assignee_id)
    )
  );

create policy "Members can read issue events"
  on public.issue_events
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.issues i
      where i.id = issue_events.issue_id
        and public.is_workspace_member(i.workspace_id)
    )
  );

create trigger set_issues_updated_at
  before update on public.issues
  for each row
  execute function public.set_updated_at();

-- An issue keeps its workspace and its reporter for life. The update policy
-- cannot see the old row, so this check runs as a trigger.
create function public.guard_issue_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.workspace_id <> old.workspace_id
    or new.reporter_id <> old.reporter_id
  then
    raise exception 'An issue keeps its workspace and its reporter.'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

revoke execute on function public.guard_issue_update()
  from public, anon, authenticated;

create trigger guard_issue_update
  before update on public.issues
  for each row
  execute function public.guard_issue_update();

-- Write the activity row for each change. The function runs as the owner so a
-- member does not need an insert policy on issue_events.
create function public.log_issue_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := (select auth.uid());
begin
  if tg_op = 'INSERT' then
    insert into public.issue_events (issue_id, actor_id, event_type)
    values (new.id, new.reporter_id, 'created');
    return null;
  end if;

  if new.status is distinct from old.status then
    insert into public.issue_events
      (issue_id, actor_id, event_type, old_value, new_value)
    values
      (new.id, actor, 'status_changed', old.status, new.status);
  end if;

  if new.priority is distinct from old.priority then
    insert into public.issue_events
      (issue_id, actor_id, event_type, old_value, new_value)
    values
      (new.id, actor, 'priority_changed', old.priority, new.priority);
  end if;

  if new.assignee_id is distinct from old.assignee_id then
    insert into public.issue_events
      (issue_id, actor_id, event_type, old_value, new_value)
    values
      (new.id, actor, 'assignee_changed',
        old.assignee_id::text, new.assignee_id::text);
  end if;

  if new.title is distinct from old.title
    or new.description is distinct from old.description
  then
    insert into public.issue_events (issue_id, actor_id, event_type)
    values (new.id, actor, 'edited');
  end if;

  return null;
end;
$$;

revoke execute on function public.log_issue_event()
  from public, anon, authenticated;

create trigger log_issue_event
  after insert or update on public.issues
  for each row
  execute function public.log_issue_event();
