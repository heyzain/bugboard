"use client";

import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

// Listens for changes to this bug, its comments and its activity. RLS decides
// which change rows reach this client, so an event from another workspace
// never arrives. On any change it asks the server for the page again, so the
// server code stays the only place that reads data.
//
// The subscriptions carry no row filter: filtered Postgres Changes did not
// deliver events here, so the page refreshes on any change in the workspace.
export function IssueLive({ issueId }: { issueId: string }) {
  const router = useRouter();
  const [joined, setJoined] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`issue-${issueId}-${crypto.randomUUID()}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "issues" },
        () => router.refresh(),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "comments" },
        () => router.refresh(),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "issue_events" },
        () => router.refresh(),
      )
      .subscribe((status) => {
        setJoined(status === "SUBSCRIBED");
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [issueId, router]);

  return (
    <span className="flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs text-muted-foreground">
      <span
        className={
          joined
            ? "size-1.5 rounded-full bg-emerald-500"
            : "size-1.5 rounded-full bg-amber-500"
        }
        aria-hidden
      />
      {joined ? "Live" : "Connecting"}
    </span>
  );
}
