"use client";

import { Button } from "@/components/ui/button";
import { acceptInvitation, type ActionState } from "@/lib/workspace/actions";
import { Loader2 } from "lucide-react";
import { useActionState } from "react";

export function AcceptInvitationForm({ token }: { token: string }) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    acceptInvitation,
    null,
  );

  return (
    <form action={formAction} className="grid gap-3">
      <input type="hidden" name="token" value={token} />
      {state && !state.ok && (
        <p role="alert" className="text-sm text-destructive">
          {state.message}
        </p>
      )}
      <Button type="submit" disabled={pending} className="w-fit">
        {pending && <Loader2 className="size-4 animate-spin" />}
        {pending ? "Joining..." : "Accept invitation"}
      </Button>
    </form>
  );
}
