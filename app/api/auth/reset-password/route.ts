import { createHash } from "node:crypto";
import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { hashPassword, resetSchema } from "@/lib/password";

export async function POST(req: Request) {
  let payload: unknown;
  try {
    payload = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const parsed = resetSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Check the form and try again" },
      { status: 400 },
    );
  }

  const { token, email, password } = parsed.data;
  const hashed = createHash("sha256").update(token).digest("hex");
  const expired = { error: "That reset link has expired. Request a new one." };

  try {
    const record = await prisma.verificationToken.findFirst({
      where: { identifier: email, token: hashed },
    });

    if (!record || record.expires < new Date()) {
      if (record) {
        await prisma.verificationToken.deleteMany({
          where: { identifier: email, token: hashed },
        });
      }
      return NextResponse.json(expired, { status: 400 });
    }

    await prisma.user.update({
      where: { email },
      data: { password: await hashPassword(password) },
    });

    await prisma.verificationToken.deleteMany({ where: { identifier: email } });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Password reset failed:", error);
    return NextResponse.json(
      { error: "We couldn't reset your password just now. Please try again." },
      { status: 500 },
    );
  }
}
