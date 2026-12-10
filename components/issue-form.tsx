"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { compressScreenshot, formatFileSize } from "@/lib/images/compress-image";
import type { IssueActionState } from "@/lib/issues/actions";
import { issuePriorities } from "@/lib/issues/data";
import { maxScreenshotBytes } from "@/lib/issues/screenshot";
import { Loader2, X } from "lucide-react";
import { useActionState, useEffect, useRef, useState } from "react";

type Member = {
  userId: string;
  displayName: string;
};

type IssueValues = {
  id?: string;
  title: string;
  description: string;
  priority: string;
  assigneeId: string | null;
  screenshotPath: string | null;
};

type IssueFormProps = {
  action: (
    state: IssueActionState,
    formData: FormData,
  ) => Promise<IssueActionState>;
  members: Member[];
  issue?: IssueValues;
  submitLabel: string;
};

const selectClass =
  "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-input/30";

// One form for a new bug and for editing an existing one. It posts to a Server
// Action; the database policy checks the workspace on the server.
export function IssueForm({
  action,
  members,
  issue,
  submitLabel,
}: IssueFormProps) {
  const [state, formAction, pending] = useActionState<
    IssueActionState,
    FormData
  >(action, null);

  const [screenshot, setScreenshot] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [screenshotError, setScreenshotError] = useState<string | null>(null);
  const [compressing, setCompressing] = useState(false);
  const [removeScreenshot, setRemoveScreenshot] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  // After a save the page has the new file, so the local selection can go. The
  // user does not upload the same picture twice by pressing Save again.
  useEffect(() => {
    if (!state?.ok) {
      return;
    }

    setScreenshot(null);
    clearInputFiles();
    setPreviewUrl((current) => {
      if (current) {
        URL.revokeObjectURL(current);
      }

      return null;
    });
    setRemoveScreenshot(false);
  }, [state]);

  function clearInputFiles() {
    if (fileInput.current) {
      fileInput.current.value = "";
      fileInput.current.files = new DataTransfer().files;
    }
  }

  function clearPreview() {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    setPreviewUrl(null);
    setScreenshot(null);
    clearInputFiles();
  }

  // The browser shrinks the image to WebP here, so the Server Action receives
  // a small file. The action checks the type and the size again.
  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;

    setScreenshotError(null);

    if (!file) {
      clearPreview();
      return;
    }

    setCompressing(true);

    const optimized = await compressScreenshot(file);

    if (optimized.size > maxScreenshotBytes) {
      setScreenshotError("The screenshot is still larger than 2 MB. Try a smaller image.");
      clearPreview();
      setCompressing(false);
      return;
    }

    // Put the compressed file back into the input, so the plain form submit
    // sends the small WebP and not the original picture.
    if (fileInput.current) {
      const transfer = new DataTransfer();
      transfer.items.add(optimized);
      fileInput.current.files = transfer.files;
    }

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    setScreenshot(optimized);
    setPreviewUrl(URL.createObjectURL(optimized));
    setRemoveScreenshot(false);
    setCompressing(false);
  }

  return (
    <form action={formAction} className="grid gap-4">
      {issue?.id && <input type="hidden" name="id" value={issue.id} />}

      <div className="grid gap-2">
        <Label htmlFor="issue-title">Title</Label>
        <Input
          id="issue-title"
          name="title"
          type="text"
          placeholder="Save button does nothing"
          defaultValue={issue?.title}
          required
          minLength={1}
          maxLength={120}
          autoComplete="off"
        />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="issue-description">What happened?</Label>
        <Textarea
          id="issue-description"
          name="description"
          placeholder="What did you do, what did you expect, and what happened instead?"
          defaultValue={issue?.description}
          rows={5}
          maxLength={5000}
        />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="issue-screenshot">Screenshot (optional)</Label>
        <Input
          ref={fileInput}
          id="issue-screenshot"
          name="screenshot"
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={handleFileChange}
          disabled={compressing}
          className="h-auto cursor-pointer py-2 file:mr-3 file:rounded-md file:border-0 file:bg-secondary file:px-3 file:py-1 file:text-sm file:font-medium"
        />
        <p className="text-xs text-muted-foreground">
          PNG, JPEG or WebP. The picture is converted to WebP and shrunk before
          upload. Only workspace members can open it.
        </p>

        {compressing && (
          <p className="flex items-center gap-1 text-xs text-muted-foreground">
            <Loader2 className="size-3.5 animate-spin" /> Preparing the image...
          </p>
        )}

        {screenshotError && (
          <p role="alert" className="text-sm text-destructive">
            {screenshotError}
          </p>
        )}

        {previewUrl && screenshot && (
          <div className="flex flex-col gap-2 rounded-md border p-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewUrl}
              alt="Preview of the screenshot"
              className="max-h-48 w-auto self-start rounded-sm"
            />
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span>
                {screenshot.name} · {formatFileSize(screenshot.size)}
              </span>
              <button
                type="button"
                onClick={() => {
                  clearPreview();
                  setRemoveScreenshot(false);
                }}
                className="flex items-center gap-1 font-medium text-foreground hover:underline"
              >
                <X className="size-3.5" /> Remove
              </button>
            </div>
          </div>
        )}

        {issue?.screenshotPath && !screenshot && (
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              name="remove_screenshot"
              checked={removeScreenshot}
              onChange={(event) => setRemoveScreenshot(event.target.checked)}
              className="size-4 rounded border-input"
            />
            Remove the current screenshot
          </label>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="issue-priority">Priority</Label>
          <select
            id="issue-priority"
            name="priority"
            defaultValue={issue?.priority ?? "medium"}
            className={selectClass}
          >
            {issuePriorities.map((priority) => (
              <option key={priority.value} value={priority.value}>
                {priority.label}
              </option>
            ))}
          </select>
        </div>

        <div className="grid gap-2">
          <Label htmlFor="issue-assignee">Assignee</Label>
          <select
            id="issue-assignee"
            name="assignee_id"
            defaultValue={issue?.assigneeId ?? ""}
            className={selectClass}
          >
            <option value="">Unassigned</option>
            {members.map((member) => (
              <option key={member.userId} value={member.userId}>
                {member.displayName}
              </option>
            ))}
          </select>
        </div>
      </div>

      {state && (
        <p
          role={state.ok ? "status" : "alert"}
          className={
            state.ok ? "text-sm text-muted-foreground" : "text-sm text-destructive"
          }
        >
          {state.message}
        </p>
      )}

      <Button type="submit" disabled={pending || compressing} className="w-fit">
        {(pending || compressing) && <Loader2 className="size-4 animate-spin" />}
        {pending ? "Saving..." : compressing ? "Preparing..." : submitLabel}
      </Button>
    </form>
  );
}
