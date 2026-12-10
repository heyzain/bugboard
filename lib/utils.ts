import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// True only for a value that is set and is not the placeholder from
// .env.example.
function isSet(value: string | undefined) {
  return Boolean(value && !value.startsWith("your-"));
}

function isHttpUrl(value: string | undefined) {
  if (!isSet(value)) {
    return false;
  }

  try {
    const url = new URL(value!);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

// After sign in, send the user back to a page on this site. Reject anything
// that can leave the site, such as "//other.example".
export function safeNextPath(
  value: string | null | undefined,
  fallback: string,
) {
  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return fallback;
  }

  return value;
}

// Format a database timestamp (ISO string) without reading the clock or the
// browser locale. Server components must not call Date.now(), so the date is
// built from the string itself.
const monthNames = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export function formatDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);

  if (!match) {
    return value;
  }

  const [, year, month, day] = match;
  const monthName = monthNames[Number(month) - 1] ?? month;

  return `${Number(day)} ${monthName} ${year}`;
}

// Supabase is configured only when the URL is a real http(s) URL and the key
// is not a placeholder. Placeholder values in .env give a 500 on every page.
export const hasEnvVars =
  isHttpUrl(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
  isSet(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
