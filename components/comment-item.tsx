"use client";

import { MemberAvatar } from "@/components/member-avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  deleteComment,
  type CommentActionState,
  updateComment,
} from "@/lib/comments/actions";
import { formatDate } from "@/lib/utils";
import { useActionState, useEffect, useState } from "react";

type CommentItemProps = {
  id: string;
  issueId: string;
  authorName: string;
  body: string;
  createdAt: string;
  edited: boolean;
  canEdit: boolean;
};

// One comment in the discussion. The author can turn the text into a small
// form; the database only lets the author save or delete it. An edit adds the
// "edited" tag and keeps the comment in its place.
export function CommentItem({
  id,
  issueId,
  authorName,
  body,
  createdAt,
  edited,
  canEdit,
}: CommentItemProps) {
  const [editing, setEditing] = useState(false);
  const [state, formAction, pending] = useActionState<
    CommentActionState,
    FormData
  >(updateComment, null);

  // The saved text comes back from the server, so the form can close.
  useEffect(() => {
    if (state?.ok) {
      setEditing(false);
    }
  }, [state]);

  return (
    <li className="flex gap-3 rounded-md border p-3">
      <MemberAvatar name={authorName} size="md" />

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <span className="text-sm font-medium">{authorName}</span>
          <span className="text-xs text-muted-foreground">
            {formatDate(createdAt)}
          </span>
          {edited && (
            <span className="text-xs text-muted-foreground italic">edited</span>
          )}
          {canEdit && !editing && (
            <div className="ml-auto flex items-center gap-3">
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="text-xs font-medium text-muted-foreground hover:text-foreground"
              >
                Edit
              </button>
              <form action={deleteComment}>
                <input type="hidden" name="id" value={id} />
                <input type="hidden" name="issue_id" value={issueId} />
                <button
                  type="submit"
                  className="text-xs font-medium text-muted-foreground hover:text-destructive"
                >
                  Delete
                </button>
              </form>
            </div>
          )}
        </div>

        {editing ? (
          <form action={formAction} className="mt-2 grid gap-2">
            <input type="hidden" name="id" value={id} />
            <input type="hidden" name="issue_id" value={issueId} />
            <Textarea
              name="body"
              defaultValue={body}
              rows={3}
              maxLength={2000}
              required
              aria-label="Edit your comment"
            />
            {state && !state.ok && (
              <p role="alert" className="text-sm text-destructive">
                {state.message}
              </p>
            )}
            <div className="flex items-center gap-2">
              <Button type="submit" size="sm" disabled={pending}>
                {pending ? "Saving..." : "Save"}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setEditing(false)}
              >
                Cancel
              </Button>
            </div>
          </form>
        ) : (
          <p className="mt-1 text-sm whitespace-pre-wrap">{body}</p>
        )}
      </div>
    </li>
  );
}
