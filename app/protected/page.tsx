import { redirect } from "next/navigation";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";

async function ProfileSummary() {
  const supabase = await createClient();

  const { data: claimsData, error: claimsError } =
    await supabase.auth.getClaims();

  if (claimsError || !claimsData?.claims) {
    redirect("/auth/login");
  }

  const userId = claimsData.claims.sub;

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name, created_at")
    .eq("id", userId)
    .maybeSingle();

  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold">
          {profile?.display_name ?? "Your account"}
        </h1>
        <p className="text-sm text-muted-foreground">
          {claimsData.claims.email}
        </p>
      </div>

      <div className="rounded-md border p-4 text-sm">
        {profile ? (
          <p>
            Your profile row is saved in the database. You joined on{" "}
            {new Date(profile.created_at).toLocaleDateString()}.
          </p>
        ) : (
          <p>
            No profile row was found for this account. Ask an admin to check the
            profiles migration.
          </p>
        )}
      </div>

      <p className="text-sm text-muted-foreground">
        Next step: create a workspace or join one with an invitation.
      </p>
    </>
  );
}

export default function ProtectedPage() {
  return (
    <div className="flex-1 w-full flex flex-col gap-6">
      <Suspense
        fallback={
          <p className="text-sm text-muted-foreground">Loading your profile…</p>
        }
      >
        <ProfileSummary />
      </Suspense>
    </div>
  );
}
