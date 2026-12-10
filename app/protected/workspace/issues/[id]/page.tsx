import { CommentForm } from "@/components/comment-form";
import { CommentItem } from "@/components/comment-item";
import { IssuePriorityBadge, IssueStatusBadge } from "@/components/issue-badges";
import { IssueForm } from "@/components/issue-form";
import { IssueLive } from "@/components/issue-live";
import { IssuePresence } from "@/components/issue-presence";
import { IssueStatusForm } from "@/components/issue-status-form";
import { MemberAvatar } from "@/components/member-avatar";
import { getIssueComments } from "@/lib/comments/data";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { updateIssue } from "@/lib/issues/actions";
import {
  getIssue,
  getIssueEvents,
  issuePriorityLabel,
  issueStatusLabel,
  type IssueEvent,
} from "@/lib/issues/data";
import { getIssueScreenshotUrl } from "@/lib/issues/screenshot";
import { formatDate } from "@/lib/utils";
import { getWorkspaceContext, getWorkspaceMembers } from "@/lib/workspace/data";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

type IssuePageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
};

function eventText(event: IssueEvent, names: Map<string, string>) {
  const person = (id: string | null) =>
    (id && names.get(id)) || "A member";

  switch (event.eventType) {
    case "created":
      return "reported this bug";
    case "status_changed":
      return `changed the status from ${issueStatusLabel(event.oldValue)} to ${issueStatusLabel(event.newValue)}`;
    case "priority_changed":
      return `changed the priority from ${issuePriorityLabel(event.oldValue ?? "")} to ${issuePriorityLabel(event.newValue ?? "")}`;
    case "assignee_changed":
      if (!event.newValue) {
        return `unassigned ${person(event.oldValue)}`;
      }
      return `assigned this bug to ${person(event.newValue)}`;
    case "edited":
      return "edited the title or the description";
    default:
      return "updated this bug";
  }
}

// The bug page keeps the discussion in the main column and the properties in a
// side column, so the text and the talk stay easy to read.
async function IssueDetail({ params, searchParams }: IssuePageProps) {
  const { id } = await params;
  const { error } = await searchParams;
  const { supabase, userId, displayName, membership } = await getWorkspaceContext();

  if (!userId) {
    redirect("/auth/login");
  }

  if (!membership) {
    redirect("/protected");
  }

  const issue = await getIssue(supabase, membership.workspace_id, id);

  if (!issue) {
    return (
      <div className="flex w-full flex-col gap-4">
        <Link
          href="/protected/workspace"
          className="flex w-fit items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" />
          Back to the board
        </Link>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Not found or no access</CardTitle>
            <CardDescription>
              This bug does not exist, or it belongs to another workspace.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline" size="sm">
              <Link href="/protected/workspace">Back to the board</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const [members, events, comments, screenshotUrl] = await Promise.all([
    getWorkspaceMembers(supabase, membership.workspace_id),
    getIssueEvents(supabase, issue.id),
    getIssueComments(supabase, issue.id),
    issue.screenshotPath
      ? getIssueScreenshotUrl(supabase, issue.screenshotPath)
      : Promise.resolve(null),
  ]);

  const names = new Map(members.map((member) => [member.userId, member.displayName]));
  const assigneeName = issue.assigneeId
    ? (names.get(issue.assigneeId) ?? null)
    : null;
  const reporterName = names.get(issue.reporterId) ?? "a member";

  return (
    <div className="flex w-full flex-col gap-6">
      <div className="flex flex-col gap-3">
        <Link
          href="/protected/workspace"
          className="flex w-fit items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" />
          Back to the board
        </Link>
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">
              {issue.title}
            </h1>
            <IssueStatusBadge status={issue.status} />
            <IssuePriorityBadge priority={issue.priority} />
            <IssueLive issueId={issue.id} />
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
            <span className="flex items-center gap-2">
              <MemberAvatar name={assigneeName} />
              {assigneeName ? `Assigned to ${assigneeName}` : "Unassigned"}
            </span>
            <span className="flex items-center gap-2">
              <MemberAvatar name={reporterName} />
              Reported by {reporterName} on {formatDate(issue.createdAt)}
            </span>
          </div>
          <IssuePresence
            issueId={issue.id}
            userId={userId}
            displayName={displayName ?? names.get(userId) ?? "A member"}
          />
        </div>
      </div>

      {error && (
        <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </p>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Details</CardTitle>
            </CardHeader>
            <CardContent className="text-sm whitespace-pre-wrap text-muted-foreground">
              {issue.description.length > 0
                ? issue.description
                : "No description yet. Add one below."}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Comments</CardTitle>
              <CardDescription>
                A new comment shows up here for every member who has this bug
                open.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {comments.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No comments yet. Start the discussion below.
                </p>
              ) : (
                <ul className="flex flex-col gap-3">
                  {comments.map((comment) => (
                    <CommentItem
                      key={comment.id}
                      id={comment.id}
                      issueId={issue.id}
                      authorName={names.get(comment.authorId) ?? "A member"}
                      body={comment.body}
                      createdAt={comment.createdAt}
                      edited={comment.edited}
                      canEdit={comment.authorId === userId}
                    />
                  ))}
                </ul>
              )}

              <CommentForm issueId={issue.id} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Edit the bug</CardTitle>
              <CardDescription>
                Change the text, the screenshot, the priority, or the member who
                owns this bug.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <IssueForm
                action={updateIssue}
                members={members}
                issue={{
                  id: issue.id,
                  title: issue.title,
                  description: issue.description,
                  priority: issue.priority,
                  assigneeId: issue.assigneeId,
                  screenshotPath: issue.screenshotPath,
                }}
                submitLabel="Save changes"
              />
            </CardContent>
          </Card>
        </div>

        <aside className="flex flex-col gap-6 lg:sticky lg:top-20">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Status</CardTitle>
              <CardDescription>
                A change saves at once and appears in the activity below.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <IssueStatusForm issueId={issue.id} status={issue.status} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Screenshot</CardTitle>
              <CardDescription>
                The file stays private. Only members of this workspace can open
                it.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {screenshotUrl ? (
                <a
                  href={screenshotUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="block w-fit overflow-hidden rounded-md border"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={screenshotUrl}
                    alt={`Screenshot for ${issue.title}`}
                    className="max-h-56 w-auto"
                  />
                </a>
              ) : (
                <p className="text-sm text-muted-foreground">
                  {issue.screenshotPath
                    ? "The screenshot is not available right now. Reload the page."
                    : "No screenshot attached. Add one below."}
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Activity</CardTitle>
            </CardHeader>
            <CardContent>
              {events.length === 0 ? (
                <p className="text-sm text-muted-foreground">No activity yet.</p>
              ) : (
                <ul className="flex flex-col gap-3 text-sm">
                  {events.map((event) => (
                    <li key={event.id} className="flex flex-wrap items-baseline gap-x-2">
                      <span className="font-medium">
                        {event.actorId
                          ? (names.get(event.actorId) ?? "A member")
                          : "A member"}
                      </span>
                      <span className="text-muted-foreground">
                        {eventText(event, names)}
                      </span>
                      <span className="w-full text-xs text-muted-foreground">
                        {formatDate(event.createdAt)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}

export default function IssuePage(props: IssuePageProps) {
  return (
    <div className="flex w-full flex-1 flex-col gap-6">
      <IssueDetail {...props} />
    </div>
  );
}
