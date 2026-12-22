import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";
import { Skeleton } from "@/components/ui/skeleton";
import { SignInForm } from "./SignInForm";

export const metadata: Metadata = {
  title: "Sign In",
  description: "Sign in to your Stand Firm Publishing account.",
  robots: { index: false, follow: false },
};

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const session = await auth();
  if (session?.user) {
    const { callbackUrl } = await searchParams;
    redirect(callbackUrl || "/");
  }

  return (
    <Suspense fallback={<AuthFormSkeleton />}>
      <SignInForm />
    </Suspense>
  );
}

function AuthFormSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-3 w-28" />
      <Skeleton className="h-9 w-40" />
      <Skeleton className="h-11 w-full" />
      <Skeleton className="h-11 w-full" />
      <Skeleton className="h-11 w-full" />
    </div>
  );
}
