import { BoardLive } from "@/components/board-live";
import { IssuePriorityBadge, IssueStatusBadge } from "@/components/issue-badges";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getIssues, issueStatuses } from "@/lib/issues/data";
import { formatDate } from "@/lib/utils";
import { getWorkspaceContext, getWorkspaceMembers } from "@/lib/workspace/data";
import { Plus, Settings } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

type BoardSearchParams = {
  status?: string;
};

async function IssueBoard({
  searchParams,
}: {
  searchParams: Promise<BoardSearchParams>;
}) {
  const { status } = await searchParams;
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
  const active = issueStatuses.find((item) => item.value === status)?.value;
  const visible = active
    ? issues.filter((issue) => issue.status === active)
    : issues;

  const filters = [
    { value: undefined, label: "All", count: issues.length },
    ...issueStatuses.map((item) => ({
      value: item.value as string | undefined,
      label: item.label,
      count: issues.filter((issue) => issue.status === item.value).length,
    })),
  ];

  return (
    <div className="flex w-full flex-col gap-6">
      <BoardLive workspaceId={membership.workspace_id} />
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold">
            {workspace?.name ?? "Workspace"} bugs
          </h1>
          <p className="text-sm text-muted-foreground">
            {issues.length === 0
              ? "No bugs yet. Report the first one."
              : `${issues.length} ${issues.length === 1 ? "bug" : "bugs"} reported by ${members.length} ${members.length === 1 ? "member" : "members"}.`}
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

      <div className="flex flex-wrap gap-2">
        {filters.map((filter) => {
          const isActive = filter.value === active;

          return (
            <Link
              key={filter.label}
              href={
                filter.value
                  ? `/protected/workspace?status=${filter.value}`
                  : "/protected/workspace"
              }
              className={
                isActive
                  ? "rounded-full bg-primary px-3 py-1 text-sm font-medium text-primary-foreground"
                  : "rounded-full border px-3 py-1 text-sm text-muted-foreground hover:text-foreground"
              }
            >
              {filter.label} ({filter.count})
            </Link>
          );
        })}
      </div>

      {visible.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-start gap-3 py-10 text-sm text-muted-foreground">
            <p>
              {issues.length === 0
                ? "This board is empty. When a member reports a bug, it shows up here."
                : "No bugs with this status right now."}
            </p>
            {issues.length === 0 && (
              <Button asChild size="sm">
                <Link href="/protected/workspace/issues/new">New bug</Link>
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <ul className="flex flex-col divide-y rounded-xl border">
          {visible.map((issue) => (
            <li key={issue.id}>
              <Link
                href={`/protected/workspace/issues/${issue.id}`}
                className="flex flex-col gap-2 p-4 hover:bg-muted/40"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{issue.title}</span>
                  <IssueStatusBadge status={issue.status} />
                  <IssuePriorityBadge priority={issue.priority} />
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                  <span>
                    {issue.assigneeId
                      ? `Assigned to ${names.get(issue.assigneeId) ?? "a member"}`
                      : "Unassigned"}
                  </span>
                  <span>
                    Reported by {names.get(issue.reporterId) ?? "a member"}
                  </span>
                  <span>{formatDate(issue.createdAt)}</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function WorkspacePage({
  searchParams,
}: {
  searchParams: Promise<BoardSearchParams>;
}) {
  return (
    <div className="flex w-full flex-1 flex-col gap-6">
      <IssueBoard searchParams={searchParams} />
    </div>
  );
}
