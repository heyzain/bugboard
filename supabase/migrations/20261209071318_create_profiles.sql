-- BugBoard: one profile row for each auth user.
--
-- The profile is created by a trigger on auth.users, so the app never has to
-- create it and a user can never miss one. Later tables (workspaces,
-- memberships, issues) point at profiles.id, which is the auth user id.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_display_name_length
    check (char_length(display_name) between 1 and 80)
);

comment on table public.profiles is
  'Public details of one user. The id is the auth.users id.';

alter table public.profiles enable row level security;

-- Tables in the public schema can be reached through the Data API. Give the
-- signed-in role only the actions this app needs, and give anon nothing.
grant select, update on table public.profiles to authenticated;

create policy "Users can read their own profile"
  on public.profiles
  for select
  to authenticated
  using ((select auth.uid()) = id);

-- An update policy needs USING to read the row and WITH CHECK to stop a user
-- from moving a row to another id.
create policy "Users can update their own profile"
  on public.profiles
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- No insert or delete policy: the trigger below inserts, and the row goes away
-- with the auth user through ON DELETE CASCADE.
-- Members of a workspace will read each other's names through a policy that is
-- added with the memberships table.

-- Keep updated_at correct without the app sending it.
create function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

revoke execute on function public.set_updated_at() from public, anon, authenticated;

create trigger set_profiles_updated_at
  before update on public.profiles
  for each row
  execute function public.set_updated_at();

-- Create a profile for each new auth user. Runs as the owner so it can write to
-- public.profiles, which has no insert policy for app roles.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    left(
      coalesce(
        nullif(btrim(new.raw_user_meta_data ->> 'display_name'), ''),
        nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
        'Member'
      ),
      80
    )
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- Give a profile to users that signed up before this migration.
insert into public.profiles (id, display_name)
select
  u.id,
  left(
    coalesce(
      nullif(btrim(u.raw_user_meta_data ->> 'display_name'), ''),
      nullif(split_part(coalesce(u.email, ''), '@', 1), ''),
      'Member'
    ),
    80
  )
from auth.users u
on conflict (id) do nothing;
