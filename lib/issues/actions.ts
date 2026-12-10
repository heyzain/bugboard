"use server";

import { issuePriorities, issueStatuses } from "@/lib/issues/data";
import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export type IssueActionState = {
  ok: boolean;
  message: string;
} | null;

function formValue(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function isPriority(value: string) {
  return issuePriorities.some((priority) => priority.value === value);
}

function isStatus(value: string) {
  return issueStatuses.some((status) => status.value === value);
}

// The database policy is the real guard. These checks only give the user a
// clear message before the request reaches it.
function readFields(formData: FormData) {
  const title = formValue(formData, "title");
  const description = formValue(formData, "description");
  const priority = formValue(formData, "priority") || "medium";
  const assignee = formValue(formData, "assignee_id");

  return {
    title,
    description,
    priority,
    assigneeId: assignee.length > 0 ? assignee : null,
  };
}

function fieldError(title: string, description: string) {
  if (title.length === 0) {
    return "Enter a title.";
  }

  if (title.length > 120) {
    return "Use 120 characters or fewer in the title.";
  }

  if (description.length > 5000) {
    return "Use 5000 characters or fewer in the description.";
  }

  return null;
}

export async function createIssue(
  _previousState: IssueActionState,
  formData: FormData,
): Promise<IssueActionState> {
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

  const { title, description, priority, assigneeId } = readFields(formData);
  const error = fieldError(title, description);

  if (error) {
    return { ok: false, message: error };
  }

  if (!isPriority(priority)) {
    return { ok: false, message: "Choose a priority from the list." };
  }

  const { data, error: insertError } = await supabase
    .from("issues")
    .insert({
      workspace_id: membership.workspace_id,
      title,
      description,
      priority,
      assignee_id: assigneeId,
      reporter_id: userId,
    })
    .select("id")
    .single();

  if (insertError) {
    return { ok: false, message: "Could not save the bug. Try again." };
  }

  revalidatePath("/protected/workspace");
  redirect(`/protected/workspace/issues/${data.id}`);
}

export async function updateIssue(
  _previousState: IssueActionState,
  formData: FormData,
): Promise<IssueActionState> {
  const id = formValue(formData, "id");

  if (!id) {
    return { ok: false, message: "This bug is not valid." };
  }

  const { title, description, priority, assigneeId } = readFields(formData);
  const error = fieldError(title, description);

  if (error) {
    return { ok: false, message: error };
  }

  if (!isPriority(priority)) {
    return { ok: false, message: "Choose a priority from the list." };
  }

  const supabase = await createClient();
  const { data, error: updateError } = await supabase
    .from("issues")
    .update({ title, description, priority, assignee_id: assigneeId })
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (updateError || !data) {
    return {
      ok: false,
      message: "Could not save the changes. Check that you still have access.",
    };
  }

  revalidatePath("/protected/workspace");
  revalidatePath(`/protected/workspace/issues/${id}`);

  return { ok: true, message: "Changes saved." };
}

// The status select submits as soon as the value changes. An error goes back
// to the same page as a message in the URL.
export async function setIssueStatus(formData: FormData) {
  const id = formValue(formData, "id");
  const status = formValue(formData, "status");

  if (!id || !isStatus(status)) {
    return;
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("issues")
    .update({ status })
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error || !data) {
    redirect(
      `/protected/workspace/issues/${id}?error=${encodeURIComponent("Could not change the status.")}`,
    );
  }

  revalidatePath("/protected/workspace");
  revalidatePath(`/protected/workspace/issues/${id}`);
}
