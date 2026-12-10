"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { joinWorkspace, type ActionState } from "@/lib/workspace/actions";
import { Loader2 } from "lucide-react";
import { useActionState } from "react";

export function JoinWorkspaceForm() {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    joinWorkspace,
    null,
  );

  return (
    <form action={formAction} className="grid gap-4">
      <div className="grid gap-2">
        <Label htmlFor="invitation-link">Invitation link</Label>
        <Input
          id="invitation-link"
          name="link"
          type="text"
          placeholder="Paste the link your admin sent you"
          autoComplete="off"
          required
        />
        <p className="text-xs text-muted-foreground">
          The link looks like http://127.0.0.1:3000/join/… with a code at the
          end.
        </p>
      </div>
      {state && !state.ok && (
        <p role="alert" className="text-sm text-destructive">
          {state.message}
        </p>
      )}
      <Button
        type="submit"
        variant="outline"
        className="w-full"
        disabled={pending}
      >
        {pending && <Loader2 className="size-4 animate-spin" />}
        {pending ? "Joining..." : "Join workspace"}
      </Button>
    </form>
  );
}
