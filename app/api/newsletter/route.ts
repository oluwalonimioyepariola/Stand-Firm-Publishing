import { NextResponse } from "next/server";
import { z } from "zod";
import { Resend } from "resend";

import { adminRecipients } from "@/lib/admin";

const schema = z.object({ email: z.string().email("Enter a valid email address") });

export async function POST(req: Request) {
  let payload: unknown;
  try {
    payload = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const parsed = schema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Enter a valid email address" },
      { status: 400 },
    );
  }

  const { email } = parsed.data;
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;
  const admin = adminRecipients();

  if (!apiKey || !from) {
    // Nothing to send with — accept quietly rather than showing an error.
    return NextResponse.json({ ok: true });
  }

  try {
    const resend = new Resend(apiKey);

    await resend.emails.send({
      from,
      to: email,
      subject: "You're on the list — Stand Firm Publishing",
      text: [
        "Thank you for subscribing to Stand Firm Publishing.",
        "",
        "You'll hear from us when a new title is released — and nothing else.",
        "",
        "Stand firm,",
        "Stand Firm Publishing",
      ].join("\n"),
    });

    if (admin.length > 0) {
      await resend.emails.send({
        from,
        to: admin,
        subject: "New newsletter subscriber",
        text: `${email} subscribed to the Stand Firm Publishing list.`,
      });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "We couldn't sign you up just now. Please try again." },
      { status: 502 },
    );
  }
}
