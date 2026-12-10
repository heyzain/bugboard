"use client";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { addComment, type CommentActionState } from "@/lib/comments/actions";
import { Loader2 } from "lucide-react";
import { useActionState, useEffect, useRef } from "react";

// Posts to a Server Action. The database policy checks the workspace on the
// server, and Realtime brings the new comment to the other open pages.
export function CommentForm({ issueId }: { issueId: string }) {
  const [state, formAction, pending] = useActionState<
    CommentActionState,
    FormData
  >(addComment, null);
  const form = useRef<HTMLFormElement>(null);

  // After a save the comment is in the list below, so clear the box. A second
  // press does not post the same text twice.
  useEffect(() => {
    if (state?.ok) {
      form.current?.reset();
    }
  }, [state]);

  return (
    <form ref={form} action={formAction} className="grid gap-2">
      <input type="hidden" name="issue_id" value={issueId} />
      <Label htmlFor="comment-body">Add a comment</Label>
      <Textarea
        id="comment-body"
        name="body"
        placeholder="Share what you found, or ask for more details."
        rows={3}
        maxLength={2000}
        required
      />
      {state && !state.ok && (
        <p role="alert" className="text-sm text-destructive">
          {state.message}
        </p>
      )}
      <Button type="submit" disabled={pending} className="w-fit">
        {pending && <Loader2 className="size-4 animate-spin" />}
        {pending ? "Posting..." : "Post comment"}
      </Button>
    </form>
  );
}
