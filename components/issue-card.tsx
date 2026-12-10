import { IssuePriorityBadge } from "@/components/issue-badges";
import { MemberAvatar } from "@/components/member-avatar";
import type { Issue } from "@/lib/issues/data";
import { ImageIcon, MessageSquare } from "lucide-react";
import Link from "next/link";

// One bug on the board. The whole card is a link; the meta row shows the
// priority, the number of comments, a screenshot mark and the assignee.
export function IssueCard({
  issue,
  assigneeName,
}: {
  issue: Issue;
  assigneeName: string | null;
}) {
  return (
    <Link
      href={`/protected/workspace/issues/${issue.id}`}
      className="block rounded-xl border bg-card p-3.5 transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
    >
      <p className="text-sm font-semibold leading-snug">{issue.title}</p>
      <div className="mt-3 flex items-center gap-3 text-xs text-muted-foreground">
        <IssuePriorityBadge priority={issue.priority} />
        <span className="flex items-center gap-1" title="Comments">
          <MessageSquare className="size-3.5" aria-hidden />
          {issue.commentCount}
        </span>
        {issue.screenshotPath && (
          <ImageIcon className="size-3.5" aria-label="Has a screenshot" />
        )}
        <span className="ml-auto">
          <MemberAvatar name={assigneeName} />
        </span>
      </div>
    </Link>
  );
}
