import type { WorkspaceContext } from "@/lib/workspace/data";

export const issueStatuses = [
  { value: "open", label: "Open" },
  { value: "in_progress", label: "In progress" },
  { value: "closed", label: "Closed" },
] as const;

export const issuePriorities = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
] as const;

export type IssueStatus = (typeof issueStatuses)[number]["value"];
export type IssuePriority = (typeof issuePriorities)[number]["value"];

export type Issue = {
  id: string;
  title: string;
  description: string;
  status: string;
  priority: string;
  reporterId: string;
  assigneeId: string | null;
  screenshotPath: string | null;
  commentCount: number;
  createdAt: string;
  updatedAt: string;
};

export type IssueEvent = {
  id: number;
  actorId: string | null;
  eventType: string;
  oldValue: string | null;
  newValue: string | null;
  createdAt: string;
};

export function issueStatusLabel(value: string | null) {
  return issueStatuses.find((status) => status.value === value)?.label ?? "Open";
}

export function issuePriorityLabel(value: string) {
  return issuePriorities.find((priority) => priority.value === value)?.label ?? "Medium";
}

export function isIssueStatus(value: string | undefined): value is IssueStatus {
  return issueStatuses.some((status) => status.value === value);
}

// comments(count) returns the number of rows the user may read. RLS runs on the
// join too, so the count never includes another workspace.
const issueColumns =
  "id, title, description, status, priority, reporter_id, assignee_id, screenshot_path, created_at, updated_at, comments(count)";

function toIssue(row: {
  id: string;
  title: string;
  description: string;
  status: string;
  priority: string;
  reporter_id: string;
  assignee_id: string | null;
  screenshot_path: string | null;
  created_at: string;
  updated_at: string;
  comments: { count: number }[] | null;
}): Issue {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    status: row.status,
    priority: row.priority,
    reporterId: row.reporter_id,
    assigneeId: row.assignee_id,
    screenshotPath: row.screenshot_path,
    commentCount: row.comments?.[0]?.count ?? 0,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// Newest first. The RLS policy limits the rows to the user's own workspace, so
// a wrong workspace id returns an empty list instead of another team's bugs.
export async function getIssues(
  supabase: WorkspaceContext["supabase"],
  workspaceId: string,
): Promise<Issue[]> {
  const { data } = await supabase
    .from("issues")
    .select(issueColumns)
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false });

  return (data ?? []).map(toIssue);
}

export async function getIssue(
  supabase: WorkspaceContext["supabase"],
  workspaceId: string,
  issueId: string,
): Promise<Issue | null> {
  const { data } = await supabase
    .from("issues")
    .select(issueColumns)
    .eq("id", issueId)
    .eq("workspace_id", workspaceId)
    .maybeSingle();

  return data ? toIssue(data) : null;
}

export async function getIssueEvents(
  supabase: WorkspaceContext["supabase"],
  issueId: string,
): Promise<IssueEvent[]> {
  const { data } = await supabase
    .from("issue_events")
    .select("id, actor_id, event_type, old_value, new_value, created_at")
    .eq("issue_id", issueId)
    .order("created_at", { ascending: true });

  return (data ?? []).map((row) => ({
    id: row.id,
    actorId: row.actor_id,
    eventType: row.event_type,
    oldValue: row.old_value,
    newValue: row.new_value,
    createdAt: row.created_at,
  }));
}
