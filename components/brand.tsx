import Link from "next/link";

export function Brand({ href = "/" }: { href?: string }) {
  return (
    <Link
      href={href}
      className="flex items-center gap-2.5 text-[15px] font-bold tracking-tight"
    >
      <span className="grid size-8 place-items-center rounded-[9px] bg-primary text-sm font-bold text-primary-foreground">
        B
      </span>
      BugBoard
    </Link>
  );
}
