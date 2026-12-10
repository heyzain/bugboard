import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getWorkspaceContext, getWorkspaceMembers } from "@/lib/workspace/data";
import { Settings, Users } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

async function WorkspaceHome() {
  const { supabase, userId, membership } = await getWorkspaceContext();

  if (!userId) {
    redirect("/auth/login");
  }

  if (!membership) {
    redirect("/protected");
  }

  const isAdmin = membership.role === "admin";

  const [{ data: workspace }, members] = await Promise.all([
    supabase
      .from("workspaces")
      .select("name, created_at")
      .eq("id", membership.workspace_id)
      .maybeSingle(),
    getWorkspaceMembers(supabase, membership.workspace_id),
  ]);

  let openInvitations: number | null = null;

  if (isAdmin) {
    const { count } = await supabase
      .from("invitations")
      .select("id", { count: "exact", head: true })
      .eq("workspace_id", membership.workspace_id)
      .is("accepted_at", null);
    openInvitations = count ?? 0;
  }

  return (
    <div className="flex w-full flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold">{workspace?.name ?? "Workspace"}</h1>
          <p className="text-sm text-muted-foreground">
            You are {isAdmin ? "the admin" : "a member"} of this workspace.
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href="/protected/workspace/settings">
            <Settings className="size-4" />
            Workspace settings
          </Link>
        </Button>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Users className="size-4" />
              Team
            </CardTitle>
            <CardDescription>
              {members.length} {members.length === 1 ? "member" : "members"} on
              this board.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-2 text-sm">
            {members.map((member) => (
              <div key={member.userId} className="flex items-center gap-2">
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                  {member.displayName.charAt(0).toUpperCase()}
                </span>
                <span className="font-medium">{member.displayName}</span>
                {member.role === "admin" && (
                  <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
                    admin
                  </span>
                )}
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Invitations</CardTitle>
            <CardDescription>
              {isAdmin
                ? openInvitations === 0
                  ? "No open invitations. Invite a teammate from settings."
                  : `${openInvitations} open ${openInvitations === 1 ? "invitation" : "invitations"}.`
                : "Only the workspace admin can invite or remove people."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild size="sm" variant={isAdmin ? "default" : "outline"}>
              <Link href="/protected/workspace/settings">
                {isAdmin ? "Invite teammates" : "See workspace settings"}
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      <div className="rounded-xl border border-dashed p-6 text-sm text-muted-foreground">
        The bug board comes next. When you are ready, this workspace gets a list
        of bugs, owners and statuses.
      </div>
    </div>
  );
}

export default function WorkspacePage() {
  return (
    <div className="flex w-full flex-1 flex-col gap-6">
      <WorkspaceHome />
    </div>
  );
}
