import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { AuthHeading } from "@/components/auth/AuthHeading";

export const metadata: Metadata = {
  title: "Sign-in problem",
  robots: { index: false, follow: false },
};

const MESSAGES: Record<string, { title: string; body: string }> = {
  Configuration: {
    title: "Sign-in isn't available",
    body: "Something is misconfigured on our side. Please try again shortly — we've been notified.",
  },
  AccessDenied: {
    title: "Access denied",
    body: "That account isn't permitted to sign in here.",
  },
  Verification: {
    title: "That link has expired",
    body: "Sign-in links can only be used once. Request a new one and try again.",
  },
  OAuthAccountNotLinked: {
    title: "Account already exists",
    body: "That email is already registered with a different sign-in method. Use the method you signed up with.",
  },
  credentials: {
    title: "Those details don't match",
    body: "The email and password combination wasn't recognised.",
  },
};

export default async function AuthErrorPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const content = (error && MESSAGES[error]) || {
    title: "We couldn't sign you in",
    body: "Something went wrong on the way. Try again, and if it keeps happening let us know.",
  };

  return (
    <div>
      <AuthHeading eyebrow="Sign In" title={content.title} description={content.body} />
      <div className="flex flex-wrap gap-3">
        <Button asChild size="lg">
          <Link href="/auth/signin">Try Again</Link>
        </Button>
        <Button variant="outline" size="lg" asChild>
          <Link href="/contact">Contact Us</Link>
        </Button>
      </div>
    </div>
  );
}
