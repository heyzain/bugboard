import type { WorkspaceContext } from "@/lib/workspace/data";

export const issueScreenshotBucket = "issue-screenshots";
export const maxScreenshotBytes = 2 * 1024 * 1024;

type Supabase = WorkspaceContext["supabase"];

const extensionByType: Record<string, string> = {
  "image/webp": "webp",
  "image/jpeg": "jpg",
  "image/png": "png",
};

// The browser shrinks the picture to WebP before the form submits. These
// checks still run on the server, because a browser check is not a guard.
export function screenshotProblem(file: File) {
  if (!extensionByType[file.type]) {
    return "Use a PNG, JPEG or WebP image.";
  }

  if (file.size > maxScreenshotBytes) {
    return "The screenshot is still larger than 2 MB. Try a smaller image.";
  }

  return null;
}

// The path carries the workspace and the issue, so the Storage policy can
// check both without a lookup table. A new name for each upload keeps the old
// file from being overwritten before the row is updated.
export async function uploadIssueScreenshot(
  supabase: Supabase,
  workspaceId: string,
  issueId: string,
  file: File,
) {
  const extension = extensionByType[file.type] ?? "webp";
  const path = `${workspaceId}/${issueId}/${crypto.randomUUID()}.${extension}`;

  const { error } = await supabase.storage
    .from(issueScreenshotBucket)
    .upload(path, file, { contentType: file.type, upsert: false });

  if (error) {
    return null;
  }

  return path;
}

// Called after the row no longer points at the file, so a replaced screenshot
// never leaves an orphan object in the bucket.
export async function removeIssueScreenshot(
  supabase: Supabase,
  path: string,
) {
  await supabase.storage.from(issueScreenshotBucket).remove([path]);
}

// A short-lived signed URL for the private file. The page makes a new one on
// each render, so no public link is ever stored.
export async function getIssueScreenshotUrl(
  supabase: Supabase,
  path: string,
) {
  const { data } = await supabase.storage
    .from(issueScreenshotBucket)
    .createSignedUrl(path, 60 * 60);

  return data?.signedUrl ?? null;
}
