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

// Supabase is configured only when the URL is a real http(s) URL and the key
// is not a placeholder. Placeholder values in .env give a 500 on every page.
export const hasEnvVars =
  isHttpUrl(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
  isSet(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
