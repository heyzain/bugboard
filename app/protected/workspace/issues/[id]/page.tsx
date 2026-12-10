import { CommentForm } from "@/components/comment-form";
import { IssuePriorityBadge, IssueStatusBadge } from "@/components/issue-badges";
import { IssueForm } from "@/components/issue-form";
import { IssueLive } from "@/components/issue-live";
import { IssueStatusForm } from "@/components/issue-status-form";
import { deleteComment } from "@/lib/comments/actions";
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

async function IssueDetail({ params, searchParams }: IssuePageProps) {
  const { id } = await params;
  const { error } = await searchParams;
  const { supabase, userId, membership } = await getWorkspaceContext();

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

  return (
    <div className="flex w-full flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Link
          href="/protected/workspace"
          className="flex w-fit items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" />
          Back to the board
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-bold">{issue.title}</h1>
          <IssueStatusBadge status={issue.status} />
          <IssuePriorityBadge priority={issue.priority} />
          <IssueLive issueId={issue.id} />
        </div>
        <p className="text-sm text-muted-foreground">
          Reported by {names.get(issue.reporterId) ?? "a member"} on{" "}
          {formatDate(issue.createdAt)}. Assigned to{" "}
          {issue.assigneeId
            ? (names.get(issue.assigneeId) ?? "a member")
            : "nobody yet"}
          .
        </p>
      </div>

      {error && (
        <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </p>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Status</CardTitle>
          <CardDescription>
            A change saves at once and appears in the activity list below.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <IssueStatusForm issueId={issue.id} status={issue.status} />
        </CardContent>
      </Card>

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
            A new comment shows up here for every member who has this bug open.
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
                <li key={comment.id} className="rounded-md border p-3">
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <span className="text-sm font-medium">
                      {names.get(comment.authorId) ?? "A member"}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {formatDate(comment.createdAt)}
                    </span>
                    {comment.authorId === userId && (
                      <form action={deleteComment} className="ml-auto">
                        <input type="hidden" name="id" value={comment.id} />
                        <input type="hidden" name="issue_id" value={issue.id} />
                        <button
                          type="submit"
                          className="text-xs font-medium text-muted-foreground hover:text-destructive"
                        >
                          Delete
                        </button>
                      </form>
                    )}
                  </div>
                  <p className="mt-1 text-sm whitespace-pre-wrap">
                    {comment.body}
                  </p>
                </li>
              ))}
            </ul>
          )}

          <CommentForm issueId={issue.id} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Screenshot</CardTitle>
          <CardDescription>
            The file stays private. Only members of this workspace can open it.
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
                className="max-h-80 w-auto"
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
          <CardTitle className="text-base">Edit the bug</CardTitle>
          <CardDescription>
            Change the text, the screenshot, the priority, or the member who owns
            this bug.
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

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Activity</CardTitle>
          <CardDescription>
            Status, priority and owner changes land here.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {events.length === 0 ? (
            <p className="text-sm text-muted-foreground">No activity yet.</p>
          ) : (
            <ul className="flex flex-col gap-3 text-sm">
              {events.map((event) => (
                <li key={event.id} className="flex flex-wrap items-baseline gap-x-2">
                  <span className="font-medium">
                    {event.actorId ? (names.get(event.actorId) ?? "A member") : "A member"}
                  </span>
                  <span className="text-muted-foreground">
                    {eventText(event, names)}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {formatDate(event.createdAt)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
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
