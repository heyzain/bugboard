-- BugBoard: the discussion under one bug.
--
-- A comment belongs to one issue and to the workspace of that issue. Any
-- member of the workspace can read and write comments. Only the author can
-- delete a comment, so the record of what other people said stays intact.
-- The app never edits a comment, so the table has no update grant or policy.

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  issue_id uuid not null references public.issues (id) on delete cascade,
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now(),
  constraint comments_body_length
    check (char_length(btrim(body)) between 1 and 2000)
);

comment on table public.comments is
  'One message in the discussion of an issue. Read and written by members.';

create index comments_issue_created_idx
  on public.comments (issue_id, created_at);

alter table public.comments enable row level security;

grant select, insert, delete on table public.comments to authenticated;

-- The workspace must be the one the issue belongs to, so a comment cannot be
-- moved into another team's discussion.
create function public.guard_comment_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1
    from public.issues i
    where i.id = new.issue_id
      and i.workspace_id = new.workspace_id
  ) then
    raise exception 'A comment must stay in the workspace of its issue.'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

revoke execute on function public.guard_comment_insert()
  from public, anon, authenticated;

create trigger guard_comment_insert
  before insert on public.comments
  for each row
  execute function public.guard_comment_insert();

create policy "Members can read comments"
  on public.comments
  for select
  to authenticated
  using (public.is_workspace_member(workspace_id));

create policy "Members can write comments"
  on public.comments
  for insert
  to authenticated
  with check (
    public.is_workspace_member(workspace_id)
    and author_id = (select auth.uid())
  );

create policy "Authors can delete their comments"
  on public.comments
  for delete
  to authenticated
  using (
    public.is_workspace_member(workspace_id)
    and author_id = (select auth.uid())
  );
