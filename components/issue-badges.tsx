import { Badge } from "@/components/ui/badge";
import { issuePriorityLabel, issueStatusLabel } from "@/lib/issues/data";
import { cn } from "@/lib/utils";

export function IssueStatusBadge({ status }: { status: string }) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "border-transparent",
        status === "open" && "bg-amber-500/15 text-amber-700 dark:text-amber-400",
        status === "in_progress" && "bg-sky-500/15 text-sky-700 dark:text-sky-400",
        status === "closed" && "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
      )}
    >
      {issueStatusLabel(status)}
    </Badge>
  );
}

export function IssuePriorityBadge({ priority }: { priority: string }) {
  return (
    <Badge
      variant="outline"
      className={cn(
        priority === "high" && "border-destructive/40 text-destructive",
        priority === "medium" && "border-amber-500/40 text-amber-700 dark:text-amber-400",
        priority === "low" && "border-border text-muted-foreground",
      )}
    >
      {issuePriorityLabel(priority)}
    </Badge>
  );
}
