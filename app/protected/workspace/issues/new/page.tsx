import { IssueForm } from "@/components/issue-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { createIssue } from "@/lib/issues/actions";
import { getWorkspaceContext, getWorkspaceMembers } from "@/lib/workspace/data";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

async function NewIssue() {
  const { supabase, userId, membership } = await getWorkspaceContext();

  if (!userId) {
    redirect("/auth/login");
  }

  if (!membership) {
    redirect("/protected");
  }

  const members = await getWorkspaceMembers(supabase, membership.workspace_id);

  return (
    <div className="flex w-full flex-col gap-6">
      <div className="flex flex-col gap-1">
        <Link
          href="/protected/workspace"
          className="flex w-fit items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" />
          Back to the board
        </Link>
        <h1 className="text-2xl font-bold">New bug</h1>
        <p className="text-sm text-muted-foreground">
          Describe the problem, choose a priority and add a screenshot if it
          helps. Pick an owner if you know who should fix it.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Bug report</CardTitle>
          <CardDescription>
            The bug starts with the status Open. You can add a screenshot now or
            from the bug page later.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <IssueForm
            action={createIssue}
            members={members}
            submitLabel="Create bug"
          />
        </CardContent>
      </Card>
    </div>
  );
}

export default function NewIssuePage() {
  return (
    <div className="flex w-full flex-1 flex-col gap-6">
      <NewIssue />
    </div>
  );
}
