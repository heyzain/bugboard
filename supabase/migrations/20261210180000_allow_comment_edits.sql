-- BugBoard: let an author fix the text of their own comment.
--
-- An edit keeps the same row, so the discussion order does not change. The
-- row gets a flag that shows the "edited" tag in the app; the time of the edit
-- is not stored. The issue, the workspace and the author never change, so a
-- comment cannot move to another bug or another person.

alter table public.comments
  add column edited boolean not null default false;

comment on table public.comments is
  'One message in the discussion of an issue. The author can edit or delete it.';

grant update on table public.comments to authenticated;

create policy "Authors can edit their comments"
  on public.comments
  for update
  to authenticated
  using (
    public.is_workspace_member(workspace_id)
    and author_id = (select auth.uid())
  )
  with check (
    public.is_workspace_member(workspace_id)
    and author_id = (select auth.uid())
  );

-- The update policy cannot see the old row, so this check runs as a trigger.
create function public.guard_comment_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.issue_id is distinct from old.issue_id
    or new.workspace_id is distinct from old.workspace_id
    or new.author_id is distinct from old.author_id
  then
    raise exception 'A comment keeps its issue, workspace and author.'
      using errcode = '42501';
  end if;

  new.edited := true;
  new.created_at := old.created_at;

  return new;
end;
$$;

revoke execute on function public.guard_comment_update()
  from public, anon, authenticated;

create trigger guard_comment_update
  before update on public.comments
  for each row
  execute function public.guard_comment_update();
