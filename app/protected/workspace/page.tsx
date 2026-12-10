import { BoardLive } from "@/components/board-live";
import { IssueCard } from "@/components/issue-card";
import { Button } from "@/components/ui/button";
import { getIssues, issueStatuses } from "@/lib/issues/data";
import { getWorkspaceContext, getWorkspaceMembers } from "@/lib/workspace/data";
import { Inbox, Plus, Settings } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

// The board is three columns, one per status. Each column is a compact list of
// cards, so the team can see the whole flow at a glance.
async function IssueBoard() {
  const { supabase, userId, membership } = await getWorkspaceContext();

  if (!userId) {
    redirect("/auth/login");
  }

  if (!membership) {
    redirect("/protected");
  }

  const [{ data: workspace }, members, issues] = await Promise.all([
    supabase
      .from("workspaces")
      .select("name")
      .eq("id", membership.workspace_id)
      .maybeSingle(),
    getWorkspaceMembers(supabase, membership.workspace_id),
    getIssues(supabase, membership.workspace_id),
  ]);

  const names = new Map(members.map((member) => [member.userId, member.displayName]));
  const openCount = issues.filter((issue) => issue.status !== "closed").length;
  const name = workspace?.name ?? "this workspace";

  return (
    <div className="flex w-full flex-col gap-6">
      <BoardLive workspaceId={membership.workspace_id} />

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">Bug board</h1>
          <p className="text-sm text-muted-foreground">
            {issues.length === 0
              ? `No bugs yet in ${name}.`
              : `${openCount} open ${openCount === 1 ? "bug" : "bugs"} in ${name}.`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button asChild variant="outline">
            <Link href="/protected/workspace/settings">
              <Settings className="size-4" />
              Settings
            </Link>
          </Button>
          <Button asChild>
            <Link href="/protected/workspace/issues/new">
              <Plus className="size-4" />
              New bug
            </Link>
          </Button>
        </div>
      </div>

      {issues.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-dashed bg-card px-6 py-14 text-center">
          <span className="mb-4 grid size-16 place-items-center rounded-2xl bg-accent text-accent-foreground">
            <Inbox className="size-7" aria-hidden />
          </span>
          <h2 className="text-lg font-semibold">No bugs reported yet</h2>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            Report the first bug to give your team something to triage, assign
            and close.
          </p>
          <Button asChild className="mt-5">
            <Link href="/protected/workspace/issues/new">
              <Plus className="size-4" />
              Report a bug
            </Link>
          </Button>
        </div>
      ) : (
        <div className="grid items-start gap-4 md:grid-cols-3">
          {issueStatuses.map((column) => {
            const columnIssues = issues.filter(
              (issue) => issue.status === column.value,
            );

            return (
              <section
                key={column.value}
                aria-label={column.label}
                className="flex flex-col gap-3 rounded-xl bg-muted/60 p-3"
              >
                <div className="flex items-center gap-2 px-1 pt-1">
                  <h2 className="text-sm font-semibold">{column.label}</h2>
                  <span className="rounded-full bg-card px-2 text-xs font-semibold text-muted-foreground">
                    {columnIssues.length}
                  </span>
                </div>

                {columnIssues.length === 0 ? (
                  <p className="rounded-lg px-1 py-4 text-center text-xs text-muted-foreground">
                    Nothing here yet
                  </p>
                ) : (
                  columnIssues.map((issue) => (
                    <IssueCard
                      key={issue.id}
                      issue={issue}
                      assigneeName={
                        issue.assigneeId
                          ? (names.get(issue.assigneeId) ?? null)
                          : null
                      }
                    />
                  ))
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function WorkspacePage() {
  return (
    <div className="flex w-full flex-1 flex-col gap-6">
      <IssueBoard />
    </div>
  );
}
