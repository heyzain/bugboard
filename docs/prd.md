# PRD: Tiny Team Bug Board

## 1. What the project is

A small web app where a team can report bugs, assign someone to fix them, discuss the work, and track its status. A reporter can attach a screenshot, and team members can see updates as they happen.

The project is mainly a **Supabase learning app**. The bug board gives you practical reasons to use Supabase features without building a large product.

**Example:** Maya creates a workspace called “Weekend Project,” reports “Save button does nothing,” adds a screenshot, and assigns it to Leo. Leo changes the status to “In progress” and leaves a comment. Maya sees both updates without refreshing.

## 2. Who it’s for

- **Workspace member:** reports bugs, comments, and follows progress.
- **Workspace admin:** creates the workspace, invites members, and manages workspace membership.

For the MVP, each user belongs to one workspace. Keep roles simple: `admin` and `member`.

## 3. The core problem

Small teams often report bugs in chats, where details get lost and nobody knows who is handling what. This app gives each report a clear owner, status, discussion, and optional screenshot.

## 4. MVP goals

A user can:

- Sign up and sign in.
- Create a workspace or join one through an invitation.
- Create, view, edit, and close bug reports.
- Set a title, description, priority, and status.
- Assign a bug to a workspace member.
- Comment on a bug and attach a screenshot.
- Edit or delete their own comment. An edited comment shows an “edited” tag.
- See new comments and status changes appear live.
- Only access data belonging to their workspace.

## 5. Out of scope for the first version

Skip billing, public workspaces, complex permission systems, project roadmaps, mobile apps, elaborate dashboards, and external integrations. Add advanced Supabase experiments after the core flows work.

## 6. Main user flows

### A. New user creates a workspace

1. User opens the app and chooses **Sign up**.
2. They register with email and password.
3. After confirming their email, they sign in.
4. With no workspace yet, they see **Create a workspace** or **Join with invitation**.
5. They enter a workspace name and create it.
6. The app makes them the workspace admin and opens the bug board.

### B. Admin invites a teammate

1. Admin opens **Workspace settings**.
2. They enter a teammate’s email and choose **Invite**.
3. The teammate receives an invitation link.
4. The teammate signs in or creates an account.
5. The app adds them to the workspace and opens its board.

For the first pass, an invitation can be a generated link stored in the database. Sending real email can come later as an Edge Function exercise.

### C. Member reports a bug

1. Member chooses **New bug**.
2. They enter a title and description.
3. They choose a priority and optionally attach a screenshot.
4. They submit the report.
5. The bug appears on the board with status **Open**.

### D. Member triages and assigns a bug

1. A member opens a bug.
2. They choose an assignee and set a priority.
3. They change the status, such as **Open → In progress**.
4. The change is saved and recorded in the activity history.
5. Other members viewing the board see the update live.

### E. Members discuss a bug

1. A member opens a bug and writes a comment.
2. The comment appears in the discussion.
3. The author can edit the text of their comment or delete it. An edited comment shows an “edited” tag.
4. Other members viewing the same bug see it without refreshing.
5. The reporter can add more information or a screenshot.
6. When fixed, a member changes the status to **Closed**.

### F. A user tries to access another workspace’s bug

1. The user opens a bug link they are not authorized to view.
2. Supabase’s Row Level Security policy rejects the read.
3. The app shows a simple **Not found or no access** message.

This is a key learning flow: verify the restriction at the database policy level, not just by hiding links in the UI.

## 7. Core screens

1. **Sign in / Sign up**
2. **Create or join workspace**
3. **Bug board** — list, status, priority, assignee, and filters
4. **Bug detail** — description, screenshot, comments, and activity
5. **Workspace settings** — members and invitations

## 8. Data to store

- **profiles:** user display name and avatar
- **workspaces:** workspace name and creator
- **memberships:** user, workspace, and role
- **invitations:** workspace, email, invite token, expiry, and accepted state
- **issues:** workspace, title, description, status, priority, reporter, assignee, and screenshot path
- **comments:** issue, author, message, timestamp, and an edited flag
- **issue_events:** issue, actor, event type, old value, new value, and timestamp

Issue screenshots live in a **private Supabase Storage bucket**. Store the file path on the issue or in a related attachment table.

## 9. Supabase learning direction

Build the project in this order:

1. **Postgres:** tables, relationships, constraints, indexes, and migrations.
2. **Auth:** sign-up, sign-in, sign-out, and user profiles.
3. **RLS:** workspace membership policies for every user-owned table and the storage bucket.
4. **Storage:** private screenshot upload and access rules.
5. **Realtime:** live issue and comment updates; Presence for teammates viewing an issue.
6. **Database functions and triggers:** record status changes in `issue_events`.
7. **Edge Functions:** accept invitation links or send invitation emails.
8. **Cron or Queues, optional:** produce a weekly summary or process notification jobs.
9. **Vector search, optional:** find similar bugs by description.

Supabase’s current platform centers on Postgres, Auth, Storage, Realtime, and Edge Functions; Cron, Queues, and vector search are useful extensions for later practice. ([Supabase docs](https://supabase.com/docs), [feature catalog](https://supabase.com/features))

## 10. Definition of done

The MVP is done when two test users in the same workspace can collaborate on bugs, while a user from another workspace cannot access those bugs or their screenshots. Comments and issue updates should appear live for connected workspace members.