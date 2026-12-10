"use client";

import { MemberAvatar } from "@/components/member-avatar";
import { createClient } from "@/lib/supabase/client";
import { useEffect, useState } from "react";

type Viewer = {
  userId: string;
  name: string;
};

// Shows the other members who have this bug open right now. Each member is
// tracked once, so two tabs of one person count as one viewer. Presence state
// lives only in the channel; the database stores nothing.
export function IssuePresence({
  issueId,
  userId,
  displayName,
}: {
  issueId: string;
  userId: string;
  displayName: string;
}) {
  const [viewers, setViewers] = useState<Viewer[]>([]);

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase.channel(`issue-presence-${issueId}`, {
      config: { presence: { key: userId } },
    });

    channel
      .on("presence", { event: "sync" }, () => {
        const state = channel.presenceState<{ name?: string }>();

        setViewers(
          Object.entries(state).map(([key, metas]) => ({
            userId: key,
            name: metas[0]?.name ?? "A member",
          })),
        );
      })
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          void channel.track({ name: displayName });
        }
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [issueId, userId, displayName]);

  const others = viewers.filter((viewer) => viewer.userId !== userId);

  if (others.length === 0) {
    return (
      <p className="text-xs text-muted-foreground">
        Only you are viewing this bug right now
      </p>
    );
  }

  const names = others.map((viewer) => viewer.name);

  return (
    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
      <span className="flex -space-x-1.5">
        {others.slice(0, 4).map((viewer) => (
          <MemberAvatar key={viewer.userId} name={viewer.name} />
        ))}
      </span>
      <span>
        <span className="font-medium text-foreground">{names.join(", ")}</span>{" "}
        {others.length === 1 ? "is" : "are"} viewing this bug now
      </span>
    </div>
  );
}
