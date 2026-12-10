"use client";

import { CopyLink } from "@/components/copy-link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { inviteMember, type ActionState } from "@/lib/workspace/actions";
import { Loader2 } from "lucide-react";
import { useActionState } from "react";

export function InviteMemberForm() {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    inviteMember,
    null,
  );

  return (
    <div className="flex flex-col gap-4">
      <form action={formAction} className="grid gap-4">
        <div className="grid gap-2">
          <Label htmlFor="invite-email">Teammate email</Label>
          <Input
            id="invite-email"
            name="email"
            type="email"
            placeholder="teammate@example.com"
            required
            maxLength={254}
            autoComplete="off"
          />
        </div>
        {state && !state.ok && (
          <p role="alert" className="text-sm text-destructive">
            {state.message}
          </p>
        )}
        <Button type="submit" disabled={pending} className="w-fit">
          {pending && <Loader2 className="size-4 animate-spin" />}
          {pending ? "Creating the link..." : "Create invitation link"}
        </Button>
      </form>

      {state?.ok && state.inviteLink && (
        <div className="flex flex-col gap-2 rounded-lg border bg-muted/40 p-3">
          <p className="text-sm font-medium">{state.message}</p>
          <CopyLink value={state.inviteLink} />
        </div>
      )}
    </div>
  );
}
