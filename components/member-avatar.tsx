import { cn } from "@/lib/utils";

// A small circle with a member's first letter. The color comes from the name,
// so a member keeps the same color on every page.
const colors = [
  "bg-[#3b5bdb]",
  "bg-[#0f8a6b]",
  "bg-[#b5528a]",
  "bg-[#c27a1a]",
];

function colorFor(name: string) {
  let total = 0;

  for (const letter of name) {
    total += letter.charCodeAt(0);
  }

  return colors[total % colors.length];
}

export function MemberAvatar({
  name,
  size = "sm",
}: {
  name: string | null | undefined;
  size?: "sm" | "md";
}) {
  const label = name?.trim();

  if (!label) {
    return (
      <span
        title="Unassigned"
        className={cn(
          "grid shrink-0 place-items-center rounded-full border border-dashed text-muted-foreground",
          size === "sm" ? "size-6 text-[11px]" : "size-8 text-xs",
        )}
      >
        ?
      </span>
    );
  }

  return (
    <span
      title={label}
      className={cn(
        "grid shrink-0 place-items-center rounded-full font-bold text-white",
        colorFor(label),
        size === "sm" ? "size-6 text-[11px]" : "size-8 text-xs",
      )}
    >
      {label.charAt(0).toUpperCase()}
    </span>
  );
}
