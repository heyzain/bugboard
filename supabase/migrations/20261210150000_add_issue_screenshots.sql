-- BugBoard: one optional screenshot per bug, in a private Storage bucket.
--
-- Files live at <workspace_id>/<issue_id>/<name>.webp. The bucket is private, so
-- the app shows the picture through a short-lived signed URL. The policies on
-- storage.objects read the issue from the path and ask the same workspace
-- membership helper as the tables, so a file can never leave its workspace.

alter table public.issues
  add column screenshot_path text;

alter table public.issues
  add constraint issues_screenshot_path_length
  check (screenshot_path is null or char_length(screenshot_path) <= 400);

-- The browser converts the picture to WebP before it uploads. Keep PNG and
-- JPEG in the list for browsers that cannot encode WebP.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'issue-screenshots',
  'issue-screenshots',
  false,
  2097152,
  array['image/webp', 'image/png', 'image/jpeg']
)
on conflict (id) do nothing;

-- True when the object path points at an issue in a workspace of the caller.
-- Runs as the owner so it can read public.issues without a second policy.
create function public.is_issue_screenshot_path(object_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.issues i
    where i.id::text = (storage.foldername(object_name))[2]
      and i.workspace_id::text = (storage.foldername(object_name))[1]
      and public.is_workspace_member(i.workspace_id)
  );
$$;

comment on function public.is_issue_screenshot_path(text) is
  'Workspace check for the issue-screenshots bucket, based on the object path.';

revoke execute on function public.is_issue_screenshot_path(text)
  from public, anon;
grant execute on function public.is_issue_screenshot_path(text)
  to authenticated;

create policy "Members can read issue screenshots"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'issue-screenshots'
    and public.is_issue_screenshot_path(name)
  );

create policy "Members can upload issue screenshots"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'issue-screenshots'
    and public.is_issue_screenshot_path(name)
  );

create policy "Members can replace issue screenshots"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'issue-screenshots'
    and public.is_issue_screenshot_path(name)
  )
  with check (
    bucket_id = 'issue-screenshots'
    and public.is_issue_screenshot_path(name)
  );

create policy "Members can delete issue screenshots"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'issue-screenshots'
    and public.is_issue_screenshot_path(name)
  );
