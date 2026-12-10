"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type ActionState = {
  ok: boolean;
  message: string;
  inviteLink?: string;
} | null;

const inviteTokenPattern =
  /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;

function formValue(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function readToken(value: string) {
  return value.match(inviteTokenPattern)?.[0] ?? null;
}

// The app shows the invitation link to the admin, because sending email is a
// later step in the PRD. Build the link from the request that created it.
async function currentOrigin() {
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

export async function createWorkspace(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims.sub;

  if (!userId) {
    return { ok: false, message: "Sign in again to create a workspace." };
  }

  const name = formValue(formData, "name");

  if (name.length === 0) {
    return { ok: false, message: "Enter a workspace name." };
  }

  if (name.length > 80) {
    return { ok: false, message: "Use 80 characters or fewer." };
  }

  const { error } = await supabase
    .from("workspaces")
    .insert({ name, created_by: userId });

  if (error) {
    if (error.code === "23505") {
      return { ok: false, message: "You already belong to a workspace." };
    }

    return { ok: false, message: "Could not create the workspace. Try again." };
  }

  revalidatePath("/", "layout");
  redirect("/protected/workspace");
}

export async function joinWorkspace(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const token = readToken(formValue(formData, "link"));

  if (!token) {
    return {
      ok: false,
      message: "Paste the full invitation link, or the code in it.",
    };
  }

  return acceptInviteToken(token);
}

export async function acceptInvitation(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const token = readToken(formValue(formData, "token"));

  if (!token) {
    return { ok: false, message: "This invitation link is not valid." };
  }

  return acceptInviteToken(token);
}

async function acceptInviteToken(token: string): Promise<ActionState> {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();

  if (!claimsData?.claims) {
    redirect(`/auth/login?next=/join/${token}`);
  }

  const { error } = await supabase.rpc("accept_invitation", {
    invite_token: token,
  });

  if (error) {
    return {
      ok: false,
      message: error.message || "Could not accept the invitation.",
    };
  }

  revalidatePath("/", "layout");
  redirect("/protected/workspace");
}

export async function inviteMember(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims.sub;

  if (!userId) {
    return { ok: false, message: "Sign in again to invite a teammate." };
  }

  const email = formValue(formData, "email").toLowerCase();

  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, message: "Enter a valid email address." };
  }

  const { data: membership } = await supabase
    .from("memberships")
    .select("workspace_id, role")
    .eq("user_id", userId)
    .maybeSingle();

  if (!membership || membership.role !== "admin") {
    return { ok: false, message: "Only a workspace admin can invite people." };
  }

  const { data, error } = await supabase
    .from("invitations")
    .insert({
      workspace_id: membership.workspace_id,
      email,
      invited_by: userId,
    })
    .select("token")
    .single();

  if (error) {
    if (error.code === "23505") {
      return {
        ok: false,
        message: "An open invitation for this email already exists. Revoke it first.",
      };
    }

    return { ok: false, message: "Could not create the invitation. Try again." };
  }

  const origin = await currentOrigin();
  revalidatePath("/protected/workspace/settings");

  return {
    ok: true,
    message: `Invitation ready for ${email}. Send this link to them.`,
    inviteLink: `${origin}/join/${data.token}`,
  };
}

export async function revokeInvitation(formData: FormData) {
  const id = formValue(formData, "id");

  if (!id) {
    return;
  }

  const supabase = await createClient();
  const { error } = await supabase.from("invitations").delete().eq("id", id);

  if (error) {
    redirect(
      `/protected/workspace/settings?error=${encodeURIComponent("Could not revoke the invitation.")}`,
    );
  }

  revalidatePath("/protected/workspace/settings");
}

export async function removeMember(formData: FormData) {
  const memberId = formValue(formData, "user_id");

  if (!memberId) {
    return;
  }

  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims.sub;

  if (!userId) {
    return;
  }

  const { data: membership } = await supabase
    .from("memberships")
    .select("workspace_id, role")
    .eq("user_id", userId)
    .maybeSingle();

  if (!membership || membership.role !== "admin") {
    redirect(
      `/protected/workspace/settings?error=${encodeURIComponent("Only a workspace admin can remove members.")}`,
    );
  }

  const { error } = await supabase
    .from("memberships")
    .delete()
    .eq("workspace_id", membership.workspace_id)
    .eq("user_id", memberId);

  if (error) {
    redirect(
      `/protected/workspace/settings?error=${encodeURIComponent("Could not remove this member.")}`,
    );
  }

  revalidatePath("/protected/workspace/settings");
  revalidatePath("/protected/workspace");
}
