"use client";

import { setIssueStatus } from "@/lib/issues/actions";
import { issueStatuses } from "@/lib/issues/data";

// A plain select that saves as soon as the value changes. The Server Action
// still checks the status value and the database policy checks the workspace.
export function IssueStatusForm({
  issueId,
  status,
}: {
  issueId: string;
  status: string;
}) {
  return (
    <form action={setIssueStatus}>
      <input type="hidden" name="id" value={issueId} />
      <select
        name="status"
        defaultValue={status}
        aria-label="Bug status"
        onChange={(event) => event.currentTarget.form?.requestSubmit()}
        className="h-9 rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-input/30"
      >
        {issueStatuses.map((item) => (
          <option key={item.value} value={item.value}>
            {item.label}
          </option>
        ))}
      </select>
    </form>
  );
}
