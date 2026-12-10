import type { WorkspaceContext } from "@/lib/workspace/data";

export type IssueComment = {
  id: string;
  authorId: string;
  body: string;
  edited: boolean;
  createdAt: string;
};

// Oldest first, so the discussion reads like a conversation. The RLS policy
// limits the rows to the workspace of the caller.
export async function getIssueComments(
  supabase: WorkspaceContext["supabase"],
  issueId: string,
): Promise<IssueComment[]> {
  const { data } = await supabase
    .from("comments")
    .select("id, author_id, body, edited, created_at")
    .eq("issue_id", issueId)
    .order("created_at", { ascending: true });

  return (data ?? []).map((row) => ({
    id: row.id,
    authorId: row.author_id,
    body: row.body,
    edited: row.edited,
    createdAt: row.created_at,
  }));
}
