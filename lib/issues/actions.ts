"use server";

import { issuePriorities, issueStatuses } from "@/lib/issues/data";
import {
  removeIssueScreenshot,
  screenshotProblem,
  uploadIssueScreenshot,
} from "@/lib/issues/screenshot";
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

function readScreenshot(formData: FormData) {
  const file = formData.get("screenshot");
  return file instanceof File && file.size > 0 ? file : null;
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

  const screenshot = readScreenshot(formData);

  if (screenshot) {
    const problem = screenshotProblem(screenshot);

    if (problem) {
      return { ok: false, message: problem };
    }
  }

  // The id comes from here so the file path can name the issue before the
  // screenshot is uploaded.
  const issueId = crypto.randomUUID();

  const { error: insertError } = await supabase
    .from("issues")
    .insert({
      id: issueId,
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

  let screenshotFailed = false;

  if (screenshot) {
    const path = await uploadIssueScreenshot(
      supabase,
      membership.workspace_id,
      issueId,
      screenshot,
    );

    if (path) {
      const { error: pathError } = await supabase
        .from("issues")
        .update({ screenshot_path: path })
        .eq("id", issueId);

      if (pathError) {
        // The row never points at the new file, so remove it now.
        await removeIssueScreenshot(supabase, path);
        screenshotFailed = true;
      }
    } else {
      screenshotFailed = true;
    }
  }

  revalidatePath("/protected/workspace");

  if (screenshotFailed) {
    redirect(
      `/protected/workspace/issues/${issueId}?error=${encodeURIComponent("The bug was saved, but the screenshot did not upload. Add it again on this page.")}`,
    );
  }

  redirect(`/protected/workspace/issues/${issueId}`);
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

  const screenshot = readScreenshot(formData);
  const removeScreenshot = formValue(formData, "remove_screenshot") === "on";

  if (screenshot) {
    const problem = screenshotProblem(screenshot);

    if (problem) {
      return { ok: false, message: problem };
    }
  }

  const supabase = await createClient();
  const { data: current } = await supabase
    .from("issues")
    .select("workspace_id, screenshot_path")
    .eq("id", id)
    .maybeSingle();

  if (!current) {
    return {
      ok: false,
      message: "Could not save the changes. Check that you still have access.",
    };
  }

  // Upload first, then point the row at the new file, then delete the old one.
  // If any step fails, no file is left without a row.
  let uploadedPath: string | null = null;

  if (screenshot) {
    uploadedPath = await uploadIssueScreenshot(
      supabase,
      current.workspace_id,
      id,
      screenshot,
    );

    if (!uploadedPath) {
      return {
        ok: false,
        message: "The screenshot did not upload. Try again with a smaller image.",
      };
    }
  }

  const patch = {
    title,
    description,
    priority,
    assignee_id: assigneeId,
    ...(uploadedPath !== null
      ? { screenshot_path: uploadedPath }
      : removeScreenshot
        ? { screenshot_path: null }
        : {}),
  };

  const { data, error: updateError } = await supabase
    .from("issues")
    .update(patch)
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (updateError || !data) {
    if (uploadedPath) {
      await removeIssueScreenshot(supabase, uploadedPath);
    }

    return {
      ok: false,
      message: "Could not save the changes. Check that you still have access.",
    };
  }

  if (current.screenshot_path && (uploadedPath || removeScreenshot)) {
    await removeIssueScreenshot(supabase, current.screenshot_path);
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
