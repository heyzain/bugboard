import { AcceptInvitationForm } from "@/components/accept-invitation-form";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";
import Link from "next/link";

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function InviteMessage({
  title,
  text,
  children,
}: {
  title: string;
  text: string;
  children?: React.ReactNode;
}) {
  return (
    <Card className="w-full max-w-lg">
      <CardHeader>
        <CardTitle className="text-xl">{title}</CardTitle>
        <CardDescription>{text}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">{children}</CardContent>
    </Card>
  );
}

async function JoinContent({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const claims = claimsData?.claims;
  const email = (claims?.email ?? "").toLowerCase();

  const { data: preview } = uuidPattern.test(token)
    ? await supabase
        .rpc("get_invitation_preview", { invite_token: token })
        .maybeSingle()
    : { data: null };

  if (!preview) {
    return (
      <InviteMessage
        title="Invitation not found"
        text="This link is not valid. Ask your admin to send a new one."
      >
        <Button asChild variant="outline" className="w-fit">
          <Link href="/">Go to the home page</Link>
        </Button>
      </InviteMessage>
    );
  }

  if (preview.accepted_at) {
    return (
      <InviteMessage
        title="This invitation was already used"
        text={`The invitation for ${preview.email} is no longer open.`}
      >
        <Button asChild className="w-fit">
          <Link href="/protected">Go to BugBoard</Link>
        </Button>
      </InviteMessage>
    );
  }

  if (!claims) {
    return (
      <InviteMessage
        title={`Join ${preview.workspace_name}`}
        text={`This invitation is for ${preview.email} and expires on ${formatDate(preview.expires_at)}. Sign in or create an account with that email to accept it.`}
      >
        <div className="flex flex-wrap gap-2">
          <Button asChild>
            <Link href={`/auth/login?next=/join/${token}`}>Sign in</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href={`/auth/sign-up?next=/join/${token}`}>
              Create an account
            </Link>
          </Button>
        </div>
      </InviteMessage>
    );
  }

  if (email !== preview.email) {
    return (
      <InviteMessage
        title={`Join ${preview.workspace_name}`}
        text={`This invitation is for ${preview.email}, but you are signed in as ${email}. Sign out and sign in with the invited email.`}
      >
        <Button asChild variant="outline" className="w-fit">
          <Link href="/auth/login?next=/join/${token}">Use another account</Link>
        </Button>
      </InviteMessage>
    );
  }

  return (
    <InviteMessage
      title={`Join ${preview.workspace_name}`}
      text={`You are signed in as ${email}. Accept the invitation to see the team board.`}
    >
      <AcceptInvitationForm token={token} />
    </InviteMessage>
  );
}

export default function JoinPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return (
    <main className="flex min-h-svh w-full items-center justify-center p-6">
      <JoinContent params={params} />
    </main>
  );
}
