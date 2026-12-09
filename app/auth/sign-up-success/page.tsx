import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ArrowRight, MailCheck } from "lucide-react";
import Link from "next/link";

export default function Page() {
  return (
    <Card>
      <CardHeader>
        <div className="mb-2 grid size-10 place-items-center rounded-xl bg-accent text-accent-foreground">
          <MailCheck className="size-5" />
        </div>
        <CardTitle className="text-2xl">Check your email</CardTitle>
        <CardDescription>
          One more step before you can sign in.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        <p className="text-sm text-muted-foreground">
          We sent you a confirmation link. Open it to confirm your account, then
          come back and sign in.
        </p>
        <Button asChild className="w-full">
          <Link href="/auth/login">
            Go to sign in
            <ArrowRight className="size-4" />
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}
