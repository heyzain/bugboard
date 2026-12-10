import { CopyLink } from "@/components/copy-link";
import { ConfirmSubmitButton } from "@/components/confirm-submit-button";
import { InviteMemberForm } from "@/components/invite-member-form";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getWorkspaceContext, getWorkspaceMembers } from "@/lib/workspace/data";
import { formatDate } from "@/lib/utils";
import { removeMember, revokeInvitation } from "@/lib/workspace/actions";
import { ArrowLeft } from "lucide-react";
import { headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";

type SettingsSearchParams = {
  error?: string;
};

async function requestOrigin() {
  const headerList = await headers();
  const host =
    headerList.get("x-forwarded-host") ??
    headerList.get("host") ??
    "127.0.0.1:3000";
  const forwardedProto = headerList.get("x-forwarded-proto");
  const isLocal = host.startsWith("localhost") || host.startsWith("127.");
  const protocol = forwardedProto ?? (isLocal ? "http" : "https");

  return `${protocol}://${host}`;
}

async function WorkspaceSettings({
  searchParams,
}: {
  searchParams: Promise<SettingsSearchParams>;
}) {
  const { error } = await searchParams;
  const { supabase, userId, membership } = await getWorkspaceContext();

  if (!userId) {
    redirect("/auth/login");
  }

  if (!membership) {
    redirect("/protected");
  }

  const isAdmin = membership.role === "admin";

  const [{ data: workspace }, members, origin] = await Promise.all([
    supabase
      .from("workspaces")
      .select("name")
      .eq("id", membership.workspace_id)
      .maybeSingle(),
    getWorkspaceMembers(supabase, membership.workspace_id),
    requestOrigin(),
  ]);

  let invitations: {
    id: string;
    email: string;
    token: string;
    expires_at: string;
  }[] = [];

  if (isAdmin) {
    const { data } = await supabase
      .from("invitations")
      .select("id, email, token, expires_at")
      .eq("workspace_id", membership.workspace_id)
      .is("accepted_at", null)
      .order("created_at", { ascending: false });

    invitations = data ?? [];
  }

  return (
    <div className="flex w-full flex-col gap-6">
      <div className="flex flex-col gap-1">
        <Link
          href="/protected/workspace"
          className="flex w-fit items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" />
          Back to the workspace
        </Link>
        <h1 className="text-2xl font-bold">
          {workspace?.name ?? "Workspace"} settings
        </h1>
        <p className="text-sm text-muted-foreground">
          {isAdmin
            ? "Invite teammates, copy their links and remove people who left."
            : "Only the workspace admin can invite or remove people."}
        </p>
      </div>

      {error && (
        <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </p>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Members</CardTitle>
          <CardDescription>
            Everyone who can see this workspace&apos;s board.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col divide-y">
          {members.map((member) => (
            <div
              key={member.userId}
              className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0"
            >
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                {member.displayName.charAt(0).toUpperCase()}
              </span>
              <div className="flex min-w-0 flex-col">
                <span className="truncate text-sm font-medium">
                  {member.displayName}
                  {member.userId === userId && (
                    <span className="ml-1 text-xs font-normal text-muted-foreground">
                      (you)
                    </span>
                  )}
                </span>
                <span className="text-xs text-muted-foreground">
                  {member.role === "admin" ? "Admin" : "Member"} · joined{" "}
                  {formatDate(member.joinedAt)}
                </span>
              </div>
              <div className="flex-1" />
              {isAdmin && member.userId !== userId && (
                <form action={removeMember}>
                  <input type="hidden" name="user_id" value={member.userId} />
                  <ConfirmSubmitButton
                    size="sm"
                    variant="outline"
                    message={`Remove ${member.displayName} from this workspace?`}
                  >
                    Remove
                  </ConfirmSubmitButton>
                </form>
              )}
            </div>
          ))}
        </CardContent>
      </Card>

      {isAdmin && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Invite a teammate</CardTitle>
            <CardDescription>
              The app stores the invitation and shows you the link. Send the link
              yourself for now; email comes later.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <InviteMemberForm />
          </CardContent>
        </Card>
      )}

      {isAdmin && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Open invitations</CardTitle>
            <CardDescription>
              Each link works once, for the invited email, for 7 days.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {invitations.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No open invitations.
              </p>
            ) : (
              invitations.map((invitation) => (
                <div key={invitation.id} className="flex flex-col gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="font-medium">{invitation.email}</span>
                    <span className="text-xs text-muted-foreground">
                      expires {formatDate(invitation.expires_at)}
                    </span>
                    <div className="flex-1" />
                    <form action={revokeInvitation}>
                      <input type="hidden" name="id" value={invitation.id} />
                      <ConfirmSubmitButton
                        size="sm"
                        variant="ghost"
                        message={`Revoke the invitation for ${invitation.email}?`}
                      >
                        Revoke
                      </ConfirmSubmitButton>
                    </form>
                  </div>
                  <CopyLink value={`${origin}/join/${invitation.token}`} />
                </div>
              ))
            )}
          </CardContent>
        </Card>
      )}

      <div>
        <Button asChild variant="outline" size="sm">
          <Link href="/protected/workspace">
            <ArrowLeft className="size-4" />
            Back to the workspace
          </Link>
        </Button>
      </div>
    </div>
  );
}

export default function WorkspaceSettingsPage({
  searchParams,
}: {
  searchParams: Promise<SettingsSearchParams>;
}) {
  return (
    <div className="flex w-full flex-1 flex-col gap-6">
      <WorkspaceSettings searchParams={searchParams} />
    </div>
  );
}
