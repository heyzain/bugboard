import { createClient } from "@/lib/supabase/server";

export type WorkspaceContext = {
  supabase: Awaited<ReturnType<typeof createClient>>;
  userId: string | null;
  email: string | null;
  displayName: string | null;
  membership: { workspace_id: string; role: string } | null;
};

// One read for the pages under /protected. The membership decides where the
// user goes: the setup page when there is none, the board when there is one.
export async function getWorkspaceContext(): Promise<WorkspaceContext> {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const claims = claimsData?.claims;
  const userId = claims?.sub ?? null;

  if (!userId) {
    return {
      supabase,
      userId: null,
      email: null,
      displayName: null,
      membership: null,
    };
  }

  const [{ data: membership }, { data: profile }] = await Promise.all([
    supabase
      .from("memberships")
      .select("workspace_id, role")
      .eq("user_id", userId)
      .maybeSingle(),
    supabase
      .from("profiles")
      .select("display_name")
      .eq("id", userId)
      .maybeSingle(),
  ]);

  return {
    supabase,
    userId,
    email: claims?.email ?? null,
    displayName: profile?.display_name ?? null,
    membership: membership ?? null,
  };
}

export type WorkspaceMember = {
  userId: string;
  role: string;
  joinedAt: string;
  displayName: string;
};

// Members of one workspace, with the name from each profile row. Members can
// read each other's profile because of the workspace policy on profiles.
export async function getWorkspaceMembers(
  supabase: WorkspaceContext["supabase"],
  workspaceId: string,
): Promise<WorkspaceMember[]> {
  const { data: rows } = await supabase
    .from("memberships")
    .select("user_id, role, created_at")
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: true });

  if (!rows || rows.length === 0) {
    return [];
  }

  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, display_name")
    .in(
      "id",
      rows.map((row) => row.user_id),
    );

  const names = new Map(
    (profiles ?? []).map((profile) => [profile.id, profile.display_name]),
  );

  return rows.map((row) => ({
    userId: row.user_id,
    role: row.role,
    joinedAt: row.created_at,
    displayName: names.get(row.user_id) ?? "Member",
  }));
}
