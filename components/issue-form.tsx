"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { IssueActionState } from "@/lib/issues/actions";
import { issuePriorities } from "@/lib/issues/data";
import { Loader2 } from "lucide-react";
import { useActionState } from "react";

type Member = {
  userId: string;
  displayName: string;
};

type IssueValues = {
  id?: string;
  title: string;
  description: string;
  priority: string;
  assigneeId: string | null;
};

type IssueFormProps = {
  action: (
    state: IssueActionState,
    formData: FormData,
  ) => Promise<IssueActionState>;
  members: Member[];
  issue?: IssueValues;
  submitLabel: string;
};

const selectClass =
  "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-input/30";

// One form for a new bug and for editing an existing one. It posts to a Server
// Action; the database policy checks the workspace on the server.
export function IssueForm({
  action,
  members,
  issue,
  submitLabel,
}: IssueFormProps) {
  const [state, formAction, pending] = useActionState<
    IssueActionState,
    FormData
  >(action, null);

  return (
    <form action={formAction} className="grid gap-4">
      {issue?.id && <input type="hidden" name="id" value={issue.id} />}

      <div className="grid gap-2">
        <Label htmlFor="issue-title">Title</Label>
        <Input
          id="issue-title"
          name="title"
          type="text"
          placeholder="Save button does nothing"
          defaultValue={issue?.title}
          required
          minLength={1}
          maxLength={120}
          autoComplete="off"
        />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="issue-description">What happened?</Label>
        <Textarea
          id="issue-description"
          name="description"
          placeholder="What did you do, what did you expect, and what happened instead?"
          defaultValue={issue?.description}
          rows={5}
          maxLength={5000}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="issue-priority">Priority</Label>
          <select
            id="issue-priority"
            name="priority"
            defaultValue={issue?.priority ?? "medium"}
            className={selectClass}
          >
            {issuePriorities.map((priority) => (
              <option key={priority.value} value={priority.value}>
                {priority.label}
              </option>
            ))}
          </select>
        </div>

        <div className="grid gap-2">
          <Label htmlFor="issue-assignee">Assignee</Label>
          <select
            id="issue-assignee"
            name="assignee_id"
            defaultValue={issue?.assigneeId ?? ""}
            className={selectClass}
          >
            <option value="">Unassigned</option>
            {members.map((member) => (
              <option key={member.userId} value={member.userId}>
                {member.displayName}
              </option>
            ))}
          </select>
        </div>
      </div>

      {state && (
        <p
          role={state.ok ? "status" : "alert"}
          className={
            state.ok ? "text-sm text-muted-foreground" : "text-sm text-destructive"
          }
        >
          {state.message}
        </p>
      )}

      <Button type="submit" disabled={pending} className="w-fit">
        {pending && <Loader2 className="size-4 animate-spin" />}
        {pending ? "Saving..." : submitLabel}
      </Button>
    </form>
  );
}
