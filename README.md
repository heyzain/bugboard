# bugboard

Report bugs, track issues and close them together. Built with Next.js, Supabase and Tailwind CSS.

## Run locally

1. Copy `.env.example` to `.env.local` and add your Supabase values:

   ```env
   NEXT_PUBLIC_SUPABASE_URL=your-project-url
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-or-anon-key
   ```

2. Start the dev server:

   ```bash
   npm run dev
   ```

3. Open [http://localhost:3000](http://localhost:3000).

## Workspaces

- After sign up, create a workspace on `/protected`. The creator becomes the admin.
- The admin invites a teammate from the workspace settings page. The app makes an invitation link; you send the link yourself for now.
- The invited person opens the link, signs in or signs up with that email, and accepts.
- The admin can revoke an invitation or remove a member. A removed member loses access at once.
- One user belongs to one workspace in this first version.

## Bug board

- `/protected/workspace` is a three-column board, one column per status. Each card shows the priority, the number of comments, a screenshot mark and the assignee.
- **New bug** asks for a title, a description, a priority, an optional screenshot and an optional assignee. A new bug starts as **Open**.
- The bug page keeps the details, the comments and the edit form in the main column, and the status, the screenshot and the activity in a side column. Any member can change the status, the priority, the text, the screenshot or the assignee.
- Every change writes a row to `issue_events`, so the page shows the activity history.
- A screenshot goes to the private `issue-screenshots` bucket at `<workspace_id>/<issue_id>/<file>`. The browser converts it to WebP and shrinks it first, and the page shows it through a signed URL. A replaced or removed screenshot is deleted from the bucket.
- The bug page has a comments section. Any member can write a comment. Only the author can edit or delete their own comment; an edited comment shows an "edited" tag.
- The board and the bug page update themselves. Both listen to Supabase Realtime (`issues`, `comments` and `issue_events`) and ask the server for the page again when a row changes, so the database policies still decide what each member sees. Open two browser tabs to see it. The subscription has no row filter, so a page can refresh when another bug in the same workspace changes. RLS still limits which rows reach the browser.
- The bug page also shows who else has the bug open right now, through Supabase Realtime Presence. Presence data is kept in the channel and is not stored in the database.
