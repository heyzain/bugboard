-- BugBoard: workspaces, memberships and invitations.
--
-- One user belongs to one workspace (MVP rule). The workspace creator becomes
-- the admin through a trigger, so the app never writes the admin membership by
-- hand. Only admins invite, revoke invitations and remove members. All of this
-- is enforced in the database, not only in the UI.

create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_by uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint workspaces_name_length
    check (char_length(btrim(name)) between 1 and 80)
);

comment on table public.workspaces is
  'One team board. The creator is the first admin.';

create table public.memberships (
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null default 'member',
  created_at timestamptz not null default now(),
  primary key (workspace_id, user_id),
  constraint memberships_role check (role in ('admin', 'member'))
);

comment on table public.memberships is
  'Which user belongs to which workspace, and with which role.';

-- MVP rule: one workspace per user. The unique index also stops a second
-- workspace from being created by the same user.
create unique index memberships_one_workspace_per_user
  on public.memberships (user_id);

create index memberships_workspace_id_idx
  on public.memberships (workspace_id);

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  email text not null,
  role text not null default 'member',
  token uuid not null unique default gen_random_uuid(),
  invited_by uuid not null references public.profiles (id) on delete cascade,
  expires_at timestamptz not null default now() + interval '7 days',
  accepted_at timestamptz,
  accepted_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint invitations_role check (role in ('admin', 'member')),
  constraint invitations_email_lower check (email = lower(btrim(email))),
  constraint invitations_email_length check (char_length(email) between 3 and 254)
);

comment on table public.invitations is
  'An invitation link for one email address. The token is the secret in the link.';

create index invitations_workspace_id_idx
  on public.invitations (workspace_id);

-- One open invitation per email and workspace. A second invite for the same
-- address replaces nothing; the app tells the admin to revoke the old one.
create unique index invitations_one_open_per_email
  on public.invitations (workspace_id, email)
  where accepted_at is null;

alter table public.workspaces enable row level security;
alter table public.memberships enable row level security;
alter table public.invitations enable row level security;

grant select, insert, update, delete on table public.workspaces to authenticated;
grant select, insert, update, delete on table public.memberships to authenticated;
grant select, insert, update, delete on table public.invitations to authenticated;

-- Policies read memberships, so a policy that queried memberships directly on
-- the memberships table would call itself. These helpers run as the owner and
-- break that loop. They return a simple yes or no, nothing else.
create function public.is_workspace_member(workspace_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.memberships m
    where m.workspace_id = $1
      and m.user_id = (select auth.uid())
  );
$$;

create function public.is_workspace_admin(workspace_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.memberships m
    where m.workspace_id = $1
      and m.user_id = (select auth.uid())
      and m.role = 'admin'
  );
$$;

create function public.shares_workspace_with(target_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.memberships mine
    join public.memberships theirs
      on theirs.workspace_id = mine.workspace_id
    where mine.user_id = (select auth.uid())
      and theirs.user_id = $1
  );
$$;

revoke execute on function public.is_workspace_member(uuid) from public, anon;
revoke execute on function public.is_workspace_admin(uuid) from public, anon;
revoke execute on function public.shares_workspace_with(uuid) from public, anon;
grant execute on function public.is_workspace_member(uuid) to authenticated;
grant execute on function public.is_workspace_admin(uuid) to authenticated;
grant execute on function public.shares_workspace_with(uuid) to authenticated;

-- Members read their workspace. Admins can rename it. Nobody deletes it here.
create policy "Members can read their workspace"
  on public.workspaces
  for select
  to authenticated
  using (public.is_workspace_member(id));

create policy "Users can create a workspace"
  on public.workspaces
  for insert
  to authenticated
  with check (created_by = (select auth.uid()));

create policy "Admins can update their workspace"
  on public.workspaces
  for update
  to authenticated
  using (public.is_workspace_admin(id))
  with check (public.is_workspace_admin(id));

-- Members see the member list of their own workspace.
create policy "Members can read their memberships"
  on public.memberships
  for select
  to authenticated
  using (public.is_workspace_member(workspace_id));

-- An admin can add a member with the member role. The admin role is not given
-- out through the API. The creator membership comes from the trigger below.
create policy "Admins can add members"
  on public.memberships
  for insert
  to authenticated
  with check (
    public.is_workspace_admin(workspace_id)
    and role = 'member'
  );

-- An admin can remove a member, but not themselves. This keeps one admin in
-- the workspace.
create policy "Admins can remove other members"
  on public.memberships
  for delete
  to authenticated
  using (
    public.is_workspace_admin(workspace_id)
    and user_id <> (select auth.uid())
  );

-- Invitations are visible to admins only. The invited user reads what they
-- need through get_invitation_preview() and accepts through accept_invitation().
create policy "Admins can read invitations"
  on public.invitations
  for select
  to authenticated
  using (public.is_workspace_admin(workspace_id));

create policy "Admins can create invitations"
  on public.invitations
  for insert
  to authenticated
  with check (
    public.is_workspace_admin(workspace_id)
    and invited_by = (select auth.uid())
    and role = 'member'
  );

create policy "Admins can revoke invitations"
  on public.invitations
  for delete
  to authenticated
  using (public.is_workspace_admin(workspace_id));

-- Members of one workspace can see each other's name and avatar. The own-row
-- policy from the profiles migration still applies too.
create policy "Members can read profiles in their workspace"
  on public.profiles
  for select
  to authenticated
  using (
    (select auth.uid()) = id
    or public.shares_workspace_with(id)
  );

create trigger set_workspaces_updated_at
  before update on public.workspaces
  for each row
  execute function public.set_updated_at();

-- Make the creator the admin of the new workspace. The unique index on
-- memberships(user_id) stops the same user from getting a second workspace, so
-- the trigger raises a clear error for that case.
create function public.handle_new_workspace()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (
    select 1 from public.memberships m where m.user_id = new.created_by
  ) then
    raise exception 'You already belong to a workspace.'
      using errcode = '23505';
  end if;

  insert into public.memberships (workspace_id, user_id, role)
  values (new.id, new.created_by, 'admin')
  on conflict (workspace_id, user_id) do nothing;

  return new;
end;
$$;

revoke execute on function public.handle_new_workspace() from public, anon, authenticated;

create trigger on_workspace_created
  after insert on public.workspaces
  for each row
  execute function public.handle_new_workspace();

-- What the invite link page shows before the user signs in: the workspace name
-- and the email the invitation is for. Anyone with the secret token can read
-- this one row.
create function public.get_invitation_preview(invite_token uuid)
returns table (
  workspace_id uuid,
  workspace_name text,
  email text,
  expires_at timestamptz,
  accepted_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select i.workspace_id, w.name, i.email, i.expires_at, i.accepted_at
  from public.invitations i
  join public.workspaces w on w.id = i.workspace_id
  where i.token = $1;
$$;

revoke execute on function public.get_invitation_preview(uuid) from public;
grant execute on function public.get_invitation_preview(uuid) to anon, authenticated;

-- Accept an invitation. The signed-in user must match the invited email and
-- must not have a workspace yet. Runs as the owner, so the membership insert is
-- not blocked by the policies above.
create function public.accept_invitation(invite_token uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  invitation public.invitations;
  current_user_id uuid := (select auth.uid());
  current_email text := lower(coalesce((select auth.jwt()) ->> 'email', ''));
begin
  if current_user_id is null then
    raise exception 'Sign in to accept an invitation.'
      using errcode = '28000';
  end if;

  select * into invitation
  from public.invitations i
  where i.token = invite_token
  for update;

  if not found then
    raise exception 'This invitation link is not valid.';
  end if;

  if invitation.accepted_at is not null then
    raise exception 'This invitation was already used.';
  end if;

  if invitation.expires_at < now() then
    raise exception 'This invitation has expired.';
  end if;

  if invitation.email <> current_email then
    raise exception 'This invitation is for % . Sign in with that email.',
      invitation.email;
  end if;

  if exists (
    select 1 from public.memberships m where m.user_id = current_user_id
  ) then
    raise exception 'You already belong to a workspace.';
  end if;

  insert into public.memberships (workspace_id, user_id, role)
  values (invitation.workspace_id, current_user_id, invitation.role);

  update public.invitations i
  set accepted_at = now(),
      accepted_by = current_user_id
  where i.id = invitation.id;

  return invitation.workspace_id;
end;
$$;

revoke execute on function public.accept_invitation(uuid) from public, anon;
grant execute on function public.accept_invitation(uuid) to authenticated;

-- Invitations that are already used no longer block a new one for the same
-- email. The partial unique index only covers open invitations.
