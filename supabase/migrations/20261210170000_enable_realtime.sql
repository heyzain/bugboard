-- BugBoard: let the board and the bug page hear about changes as they happen.
--
-- Realtime sends change rows only to a subscriber that RLS lets read them, so
-- the existing workspace policies still decide who sees what. The tables need
-- to be part of the supabase_realtime publication, and full row images are
-- required so a filter such as issue_id=eq.<id> also matches DELETE events.

do $$
begin
  alter publication supabase_realtime add table public.issues;
exception
  when duplicate_object then null;
end
$$;

do $$
begin
  alter publication supabase_realtime add table public.comments;
exception
  when duplicate_object then null;
end
$$;

do $$
begin
  alter publication supabase_realtime add table public.issue_events;
exception
  when duplicate_object then null;
end
$$;

alter table public.issues replica identity full;
alter table public.comments replica identity full;
alter table public.issue_events replica identity full;
