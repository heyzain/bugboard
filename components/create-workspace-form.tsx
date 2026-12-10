"use client";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createWorkspace, type ActionState } from "@/lib/workspace/actions";
import { Loader2 } from "lucide-react";
import { useActionState } from "react";

export function CreateWorkspaceForm() {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    createWorkspace,
    null,
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Create a workspace</CardTitle>
        <CardDescription>
          You become the admin of the workspace you create.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form action={formAction} className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="workspace-name">Workspace name</Label>
            <Input
              id="workspace-name"
              name="name"
              type="text"
              placeholder="Acme Team"
              required
              minLength={1}
              maxLength={80}
              autoComplete="off"
            />
          </div>
          {state && !state.ok && (
            <p role="alert" className="text-sm text-destructive">
              {state.message}
            </p>
          )}
          <Button type="submit" disabled={pending}>
            {pending && <Loader2 className="size-4 animate-spin" />}
            {pending ? "Creating..." : "Create workspace"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
