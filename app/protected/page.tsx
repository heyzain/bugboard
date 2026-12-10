import { CreateWorkspaceForm } from "@/components/create-workspace-form";
import { JoinWorkspaceForm } from "@/components/join-workspace-form";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getWorkspaceContext } from "@/lib/workspace/data";
import { redirect } from "next/navigation";

// The first page after sign in. A user without a workspace can create one, or
// join one with an invitation link from an admin.
async function SetupGate() {
  const { userId, membership } = await getWorkspaceContext();

  if (!userId) {
    redirect("/auth/login");
  }

  if (membership) {
    redirect("/protected/workspace");
  }

  return (
    <div className="flex w-full flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold">Set up your workspace</h1>
        <p className="text-sm text-muted-foreground">
          Create a workspace as the admin, or join a team with an invitation
          link.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <CreateWorkspaceForm />

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Join a workspace</CardTitle>
            <CardDescription>
              Paste the invitation link that your workspace admin sent you.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <JoinWorkspaceForm />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function ProtectedPage() {
  return (
    <div className="flex w-full flex-1 flex-col gap-6">
      <SetupGate />
    </div>
  );
}
