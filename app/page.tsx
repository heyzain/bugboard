import { Brand } from "@/components/brand";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  ArrowRight,
  Image as ImageIcon,
  MessageSquare,
  Plus,
  Radio,
  UserRoundCheck,
  Zap,
} from "lucide-react";
import Link from "next/link";

type Priority = "urgent" | "high" | "medium" | "low";

const priorityStyles: Record<Priority, string> = {
  urgent: "bg-destructive/10 text-destructive",
  high: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
  medium: "bg-primary/10 text-primary",
  low: "bg-secondary text-muted-foreground",
};

const columns: {
  title: string;
  bugs: {
    title: string;
    priority: Priority;
    assignee?: string;
    comments: number;
    screenshot?: boolean;
  }[];
}[] = [
  {
    title: "Open",
    bugs: [
      {
        title: "Dark mode flickers on page load",
        priority: "medium",
        comments: 0,
      },
      {
        title: "Invite link expires too early",
        priority: "urgent",
        assignee: "P",
        comments: 1,
      },
    ],
  },
  {
    title: "In progress",
    bugs: [
      {
        title: "Save button does nothing",
        priority: "high",
        assignee: "L",
        comments: 2,
        screenshot: true,
      },
      {
        title: "Filters reset after refresh",
        priority: "medium",
        assignee: "S",
        comments: 0,
      },
    ],
  },
  {
    title: "Closed",
    bugs: [
      {
        title: "Typo in the onboarding email",
        priority: "low",
        assignee: "L",
        comments: 0,
      },
    ],
  },
];

const features = [
  {
    icon: Zap,
    title: "Report in seconds",
    text: "A title, a description, a priority and an optional screenshot. The bug lands on the board as Open.",
  },
  {
    icon: UserRoundCheck,
    title: "Assign and triage",
    text: "Give every report an owner. Move it from Open to In progress to Closed, and keep the history.",
  },
  {
    icon: Radio,
    title: "Follow it live",
    text: "Comments and status changes show up for the team without a refresh. No more lost chat threads.",
  },
];

export default function Home() {
  return (
    <div className="flex min-h-svh flex-col">
      <header className="sticky top-0 z-20 border-b bg-background/85 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-4 px-4 sm:px-6">
          <Brand />
          <div className="flex-1" />
          <div className="hidden sm:block">
            <ThemeSwitcher />
          </div>
          <Button asChild variant="ghost" size="sm">
            <Link href="/auth/login">Sign in</Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/auth/sign-up">Get started</Link>
          </Button>
        </div>
      </header>

      <main className="flex-1">
        <section className="mx-auto w-full max-w-6xl px-4 pb-6 pt-14 sm:px-6 sm:pt-20">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold text-muted-foreground">
              <span className="size-1.5 rounded-full bg-emerald-500" />
              For small teams
            </span>
            <h1 className="mt-5 text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl md:text-6xl">
              Bug reports your team actually closes.
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-base text-muted-foreground sm:text-lg">
              BugBoard gives every bug an owner, a status and a discussion. One
              board for your team, no lost chat threads and no guessing who is
              fixing what.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button asChild size="lg" className="w-full sm:w-auto">
                <Link href="/auth/sign-up">
                  Create your workspace
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="w-full sm:w-auto"
              >
                <Link href="/auth/login">Sign in</Link>
              </Button>
            </div>
            <p className="mt-4 text-xs text-muted-foreground">
              Email and password sign in. Your team&apos;s bugs stay private.
            </p>
          </div>

          <div className="mx-auto mt-14 max-w-5xl rounded-2xl border bg-card p-3 shadow-lg sm:p-4">
            <div className="flex items-center gap-3 px-1 pb-3">
              <span className="text-sm font-semibold">Weekend Project</span>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                <span className="size-1.5 rounded-full bg-emerald-500" />
                Live
              </span>
              <div className="flex-1" />
              <Button size="sm" className="h-7 px-2.5 text-xs" tabIndex={-1}>
                <Plus className="size-3.5" />
                New bug
              </Button>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {columns.map((column) => (
                <section
                  key={column.title}
                  className="rounded-xl bg-secondary/60 p-2.5"
                >
                  <div className="flex items-center gap-2 px-1 pb-2.5 text-xs font-bold">
                    {column.title}
                    <span className="rounded-full bg-card px-1.5 text-[11px] font-semibold text-muted-foreground">
                      {column.bugs.length}
                    </span>
                  </div>
                  <div className="flex flex-col gap-2">
                    {column.bugs.map((bug) => (
                      <div
                        key={bug.title}
                        className="rounded-lg border bg-card p-3 shadow-sm"
                      >
                        <p className="text-[13px] font-semibold leading-snug">
                          {bug.title}
                        </p>
                        <div className="mt-2.5 flex items-center gap-2 text-[11px] text-muted-foreground">
                          <span
                            className={cn(
                              "rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize",
                              priorityStyles[bug.priority],
                            )}
                          >
                            {bug.priority}
                          </span>
                          <div className="flex-1" />
                          {bug.screenshot && <ImageIcon className="size-3.5" />}
                          <span className="inline-flex items-center gap-1">
                            <MessageSquare className="size-3.5" />
                            {bug.comments}
                          </span>
                          {bug.assignee ? (
                            <Avatar size="sm" className="size-5">
                              <AvatarFallback className="bg-primary text-[10px] font-bold text-primary-foreground">
                                {bug.assignee}
                              </AvatarFallback>
                            </Avatar>
                          ) : (
                            <Avatar size="sm" className="size-5">
                              <AvatarFallback className="text-[10px]">
                                ?
                              </AvatarFallback>
                            </Avatar>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <div className="grid gap-4 sm:grid-cols-3">
            {features.map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-xl border bg-card p-6">
                <div className="grid size-9 place-items-center rounded-lg bg-accent text-accent-foreground">
                  <Icon className="size-4" />
                </div>
                <h2 className="mt-4 text-base font-semibold">{title}</h2>
                <p className="mt-1.5 text-sm text-muted-foreground">{text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto w-full max-w-6xl px-4 pb-20 sm:px-6">
          <div className="rounded-2xl border bg-card p-8 text-center sm:p-12">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Start your team board today
            </h2>
            <p className="mx-auto mt-3 max-w-md text-sm text-muted-foreground">
              Create an account, make one workspace and invite your team. The
              first bug can be on the board in a minute.
            </p>
            <Button asChild size="lg" className="mt-6">
              <Link href="/auth/sign-up">
                Get started
                <ArrowRight className="size-4" />
              </Link>
            </Button>
          </div>
        </section>
      </main>

      <footer className="border-t">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:px-6">
          <Brand />
          <p>Built with Next.js and Supabase.</p>
        </div>
      </footer>
    </div>
  );
}
