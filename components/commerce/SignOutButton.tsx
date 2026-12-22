"use client";

import { LogOut } from "lucide-react";
import { signOut } from "next-auth/react";
import { useState } from "react";

import { Button } from "@/components/ui/button";

export function SignOutButton() {
  const [pending, setPending] = useState(false);

  return (
    <Button
      variant="outline"
      onClick={() => {
        setPending(true);
        void signOut({ callbackUrl: "/" });
      }}
      disabled={pending}
    >
      <LogOut aria-hidden />
      {pending ? "Signing out…" : "Sign Out"}
    </Button>
  );
}
