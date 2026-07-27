import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { hashPassword, registerSchema } from "@/lib/password";

export async function POST(req: Request) {
  let payload: unknown;
  try {
    payload = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const parsed = registerSchema.safeParse(payload);
  if (!parsed.success) {
    const { fieldErrors } = parsed.error.flatten();
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? "Check the form and try again",
        fields: fieldErrors,
      },
      { status: 400 },
    );
  }

  const { name, email, password } = parsed.data;

  try {
    const existing = await prisma.user.findUnique({
      where: { email },
      select: { id: true, password: true },
    });

    if (existing) {
      // An OAuth-only account can add a password by signing in with Google and
      // setting one; we never overwrite a password from an unauthenticated call.
      return NextResponse.json(
        {
          error: existing.password
            ? "An account with that email already exists. Try signing in."
            : "That email is already registered with Google. Sign in with Google instead.",
          field: "email",
        },
        { status: 409 },
      );
    }

    const user = await prisma.user.create({
      data: { name, email, password: await hashPassword(password) },
      select: { id: true, email: true, name: true },
    });

    try {
      const { sendWelcomeEmail } = await import("@/lib/email");
      await sendWelcomeEmail({ name: user.name || "friend", email: user.email });
    } catch (error) {
      console.error("Welcome email failed:", error);
    }

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json(
        { error: "An account with that email already exists.", field: "email" },
        { status: 409 },
      );
    }
    console.error("Registration failed:", error);
    return NextResponse.json(
      { error: "We couldn't create your account just now. Please try again." },
      { status: 500 },
    );
  }
}
