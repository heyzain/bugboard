<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# BugBoard — agent guide

Read `docs/prd.md` before you plan a feature. The PRD is the source of truth for scope.

## What BugBoard does

BugBoard is a small bug board for one team. A team works in one workspace. Members report bugs, assign an owner, discuss the work and track the status. A reporter can attach a screenshot. Comments and status changes appear live.

The product is also a Supabase learning app. Build the simple version first, in the order given in the PRD section "Supabase learning direction".

Out of scope for now: billing, public workspaces, complex permissions, roadmaps, mobile apps, big dashboards, external integrations.

## Tech stack

- Next.js (App Router) with React and TypeScript — the installed version is newer than most guides, so read `node_modules/next/dist/docs/` before you write code.
- Tailwind CSS and shadcn/ui components (Radix UI primitives).
- Supabase: Postgres, Auth, Storage, Realtime, Edge Functions.
- `@supabase/ssr` for cookie-based auth in Server Components and Route Handlers.
- `next-themes` for the light and dark theme.
- ESLint and TypeScript strict mode. Run `npm run lint` and `npm run build` before you finish.

## Folder structure

```
app/                  Routes (App Router)
  auth/               Sign-in, sign-up, password reset, confirm route
  protected/          Routes that need a signed-in user
components/           Feature components, kebab-case files
  ui/                 shadcn/ui primitives — keep them generic
lib/                  Helpers and Supabase clients
  supabase/           client.ts (browser), server.ts (server), proxy.ts (session refresh)
docs/                 PRD and project docs
supabase/             Migrations and config (create it when the first migration lands)
proxy.ts              Root proxy (middleware) that refreshes the auth session
```

Naming and style:

- Files: kebab-case, for example `login-form.tsx`, `issue-card.tsx`.
- React components: PascalCase exports in kebab-case files.
- Server code: async Server Components and Server Actions by default. Add `"use client"` only when a component needs state, effects or browser APIs.
- Import with the `@/` alias, never with long relative paths.
- Put data access in `lib/` or in Server Actions, not inside UI components.
- Keep the existing look: Tailwind utility classes and the CSS variables in `app/globals.css`. Do not add a second styling system.

## Security rules

- Never put Supabase secrets in client code. Only `NEXT_PUBLIC_*` values may reach the browser. The service-role key must stay on the server and is never committed.
- Read env values from `process.env` in server code only. Keep `.env.local` out of git; update `.env.example` when you add a variable.
- Do not trust a hidden button as access control. Every read and write is checked by a database policy.
- Store screenshots in the private bucket and serve them with signed URLs. Never make the bucket public.

## Database changes

- Change the database only with migrations in `supabase/migrations/`. Do not edit the remote schema by hand in the dashboard.
- One migration per change, timestamped file name, and a message that says why.
- Keep the schema in line with PRD section "Data to store": `profiles`, `workspaces`, `memberships`, `invitations`, `issues`, `comments`, `issue_events`.
- Add constraints, foreign keys and indexes in the same migration as the table.
- Regenerate types after a schema change, and commit them with the migration.

## Access rules for every table and bucket

- Enable Row Level Security on every table that holds user data. A table with RLS on and no policy returns no rows.
- Write policies from workspace membership: a user can only see rows of workspaces they belong to.
- Add policies for each action you need (`select`, `insert`, `update`, `delete`). Do not rely on one broad policy.
- Storage buckets need their own policies on `storage.objects`. Match the workspace by folder path, for example `<workspace_id>/<issue_id>/<file>`.
- When you add a table or a bucket, add its policies in the same change and test them as a user from another workspace.
- The MVP rule: one user belongs to one workspace. Keep roles at `admin` and `member`.

## Working style

- Touch only the files the task needs. Do not reformat, rename or refactor unrelated files.
- Do not change the theme, layout shell or UI primitives for an unrelated task.
- Do not delete a file or dependency unless the task asks for it.
- Match the current code style. Use a library only if the project already uses it.
- Keep the README and `docs/prd.md` in step with the code when behavior changes.
