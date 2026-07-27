import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { forgotSchema } from "@/lib/password";

const TTL_MINUTES = 60;

/**
 * Always answers 200. Telling an unauthenticated caller whether an address is
 * registered is an account-enumeration hole.
 */
export async function POST(req: Request) {
  let payload: unknown;
  try {
    payload = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const parsed = forgotSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Enter a valid email address" },
      { status: 400 },
    );
  }

  const { email } = parsed.data;

  try {
    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, name: true, password: true },
    });

    if (user?.password) {
      const raw = randomBytes(32).toString("base64url");
      const token = createHash("sha256").update(raw).digest("hex");
      const expires = new Date(Date.now() + TTL_MINUTES * 60 * 1000);

      await prisma.verificationToken.deleteMany({ where: { identifier: email } });
      await prisma.verificationToken.create({ data: { identifier: email, token, expires } });

      const base = process.env.NEXT_PUBLIC_APP_URL || process.env.NEXTAUTH_URL || "";
      const link = `${base}/auth/reset-password?token=${raw}&email=${encodeURIComponent(email)}`;

      if (process.env.RESEND_API_KEY) {
        const { Resend } = await import("resend");
        const { FROM_EMAIL } = await import("@/lib/email");
        const resend = new Resend(process.env.RESEND_API_KEY);
        await resend.emails.send({
          from: FROM_EMAIL,
          to: email,
          subject: "Reset your Stand Firm Publishing password",
          text: [
            `Hello${user.name ? ` ${user.name}` : ""},`,
            "",
            "Use the link below to choose a new password. It expires in one hour.",
            "",
            link,
            "",
            "If you didn't ask for this, you can ignore this email — your password will not change.",
            "",
            "Stand Firm Publishing",
          ].join("\n"),
        });
      } else {
        console.warn("[forgot-password] RESEND_API_KEY missing; reset link:", link);
      }
    }
  } catch (error) {
    console.error("Password reset request failed:", error);
  }

  return NextResponse.json({ ok: true });
}
