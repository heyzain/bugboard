import { Badge } from "@/components/ui/badge";
import { issuePriorityLabel, issueStatusLabel } from "@/lib/issues/data";
import { cn } from "@/lib/utils";

export function IssueStatusBadge({ status }: { status: string }) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "gap-1.5 rounded-full border-transparent",
        status === "open" && "bg-amber-500/15 text-amber-700 dark:text-amber-400",
        status === "in_progress" && "bg-sky-500/15 text-sky-700 dark:text-sky-400",
        status === "closed" && "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
      )}
    >
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      {issueStatusLabel(status)}
    </Badge>
  );
}

export function IssuePriorityBadge({ priority }: { priority: string }) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "gap-1.5 rounded-full border-transparent",
        priority === "high" && "bg-destructive/10 text-destructive",
        priority === "medium" && "bg-accent text-accent-foreground",
        priority === "low" && "bg-secondary text-muted-foreground",
      )}
    >
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      {issuePriorityLabel(priority)}
    </Badge>
  );
}
