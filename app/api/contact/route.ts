import { NextResponse } from "next/server";
import { z } from "zod";
import { Resend } from "resend";

import { adminRecipients } from "@/lib/admin";

const SUBJECTS = [
  "General enquiry",
  "Media & interviews",
  "Bulk & wholesale orders",
  "Speaking & events",
  "Order or delivery help",
  "Corrections & permissions",
] as const;

const schema = z.object({
  name: z.string().trim().min(2, "Please tell us your name").max(120),
  email: z.string().trim().email("Enter a valid email address"),
  subject: z.enum(SUBJECTS, { message: "Choose a subject" }),
  message: z
    .string()
    .trim()
    .min(20, "Please write at least 20 characters")
    .max(5000, "Please keep your message under 5000 characters"),
});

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
      { error: parsed.error.issues[0]?.message ?? "Please check your details" },
      { status: 400 },
    );
  }

  const { name, email, subject, message } = parsed.data;
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;
  const admin = adminRecipients();

  if (!apiKey || !from || admin.length === 0) {
    // Email isn't configured in this environment — accept quietly rather than
    // showing the sender an error they can do nothing about.
    return NextResponse.json({ ok: true });
  }

  try {
    const resend = new Resend(apiKey);

    await resend.emails.send({
      from,
      to: admin,
      replyTo: email,
      subject: `[Contact] ${subject} — ${name}`,
      text: [
        `Subject:  ${subject}`,
        `From:     ${name} <${email}>`,
        "",
        message,
        "",
        "—",
        "Sent from the Stand Firm Publishing contact form.",
      ].join("\n"),
    });

    await resend.emails.send({
      from,
      to: email,
      subject: "We've received your message — Stand Firm Publishing",
      text: [
        `Hello ${name},`,
        "",
        "Thank you for getting in touch with Stand Firm Publishing. Your message",
        "has reached us and we reply to most enquiries within two working days.",
        "",
        `Subject: ${subject}`,
        "",
        "For reference, this is what you sent:",
        "",
        message,
        "",
        "Stand firm,",
        "Stand Firm Publishing",
      ].join("\n"),
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "We couldn't send your message just now. Please try again shortly." },
      { status: 502 },
    );
  }
}
