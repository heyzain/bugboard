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
