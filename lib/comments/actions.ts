"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export type CommentActionState = {
  ok: boolean;
  message: string;
} | null;

function formValue(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

// The database policy is the real guard. These checks only give the user a
// clear message before the request reaches it.
export async function addComment(
  _previousState: CommentActionState,
  formData: FormData,
): Promise<CommentActionState> {
  const issueId = formValue(formData, "issue_id");
  const body = formValue(formData, "body");

  if (!issueId) {
    return { ok: false, message: "This bug is not valid." };
  }

  if (body.length === 0) {
    return { ok: false, message: "Write a comment first." };
  }

  if (body.length > 2000) {
    return { ok: false, message: "Use 2000 characters or fewer." };
  }

  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims.sub;

  if (!userId) {
    redirect("/auth/login");
  }

  const { data: membership } = await supabase
    .from("memberships")
    .select("workspace_id")
    .eq("user_id", userId)
    .maybeSingle();

  if (!membership) {
    redirect("/protected");
  }

  const { error } = await supabase.from("comments").insert({
    issue_id: issueId,
    workspace_id: membership.workspace_id,
    author_id: userId,
    body,
  });

  if (error) {
    return {
      ok: false,
      message: "Could not save the comment. Check that you still have access.",
    };
  }

  revalidatePath(`/protected/workspace/issues/${issueId}`);

  return { ok: true, message: "Comment added." };
}

// Only the author can edit a comment. The policy and the guard trigger reject
// anything else.
export async function updateComment(
  _previousState: CommentActionState,
  formData: FormData,
): Promise<CommentActionState> {
  const id = formValue(formData, "id");
  const issueId = formValue(formData, "issue_id");
  const body = formValue(formData, "body");

  if (!id || !issueId) {
    return { ok: false, message: "This comment is not valid." };
  }

  if (body.length === 0) {
    return { ok: false, message: "Write a comment first." };
  }

  if (body.length > 2000) {
    return { ok: false, message: "Use 2000 characters or fewer." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("comments")
    .update({ body })
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error || !data) {
    return {
      ok: false,
      message: "Could not save the comment. You can edit only your own comments.",
    };
  }

  revalidatePath(`/protected/workspace/issues/${issueId}`);

  return { ok: true, message: "Comment saved." };
}

// A member can delete only their own comment. The policy rejects anything else.
export async function deleteComment(formData: FormData) {
  const id = formValue(formData, "id");
  const issueId = formValue(formData, "issue_id");

  if (!id || !issueId) {
    return;
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("comments")
    .delete()
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error || !data) {
    redirect(
      `/protected/workspace/issues/${issueId}?error=${encodeURIComponent("Could not delete the comment. You can delete only your own comments.")}`,
    );
  }

  revalidatePath(`/protected/workspace/issues/${issueId}`);
}
