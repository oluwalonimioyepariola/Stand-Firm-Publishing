import { Resend } from "resend";

// Lazy init to avoid build-time errors
let _resend: Resend | null = null;
function getResend(): Resend {
  if (!_resend) {
    _resend = new Resend(process.env.RESEND_API_KEY || "re_placeholder");
  }
  return _resend;
}

// Use a proxy for ergonomics
const resend = new Proxy({} as Resend, {
  get(_target, prop) {
    return Reflect.get(getResend(), prop);
  },
});

export const FROM_EMAIL =
  process.env.RESEND_FROM_EMAIL || "Stand Firm Publishing <noreply@standfirmpublishing.com>";

// ─── Welcome Email ────────────────────────────────────────────────────────────
export async function sendWelcomeEmail({
  name,
  email,
}: {
  name: string;
  email: string;
}) {
  await resend.emails.send({
    from: FROM_EMAIL,
    to: email,
    subject: "Welcome to Stand Firm Publishing ✝️",
    html: buildWelcomeHtml(name),
  });
}

// ─── Order Confirmed ─────────────────────────────────────────────────────────
export async function sendOrderConfirmedEmail({
  name,
  email,
  orderId,
  items,
  total,
  format,
  digitalLinks,
}: {
  name: string;
  email: string;
  orderId: string;
  items: { title: string; quantity: number; price: number }[];
  total: number;
  format: "PHYSICAL" | "DIGITAL";
  digitalLinks?: { title: string; url: string }[];
}) {
  const { error } = await resend.emails.send({
    from: FROM_EMAIL,
    to: email,
    subject: `Order Confirmed — Stand Firm Publishing ✝️`,
    html: buildOrderConfirmedHtml({ name, orderId, items, total, format, digitalLinks }),
  });
  if (error) throw new Error(error.message);
}

// ─── Order Processing ─────────────────────────────────────────────────────────
export async function sendOrderProcessingEmail({
  name,
  email,
  orderId,
  comment,
}: {
  name: string;
  email: string;
  orderId: string;
  comment?: string;
}) {
  await resend.emails.send({
    from: FROM_EMAIL,
    to: email,
    subject: `Your Order is Being Prepared — Stand Firm Publishing`,
    html: buildOrderProcessingHtml({ name, orderId, comment }),
  });
}

// ─── Order Delivered ──────────────────────────────────────────────────────────
export async function sendOrderDeliveredEmail({
  name,
  email,
  orderId,
  comment,
}: {
  name: string;
  email: string;
  orderId: string;
  comment?: string;
}) {
  await resend.emails.send({
    from: FROM_EMAIL,
    to: email,
    subject: `Your Order Has Been Delivered — Stand Firm Publishing`,
    html: buildOrderDeliveredHtml({ name, orderId, comment }),
  });
}

// ─── HTML Builders ────────────────────────────────────────────────────────────

function emailWrapper(content: string) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Stand Firm Publishing</title>
</head>
<body style="margin:0;padding:0;background:#0a0f1e;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#0a0f1e;min-height:100vh;">
    <tr>
      <td align="center" style="padding:40px 20px;">
        <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#0d1530;border-radius:16px;border:1px solid rgba(212,160,23,0.3);overflow:hidden;">
          <!-- Header -->
          <tr>
            <td style="background:linear-gradient(135deg,#0a0f1e 0%,#111d3e 100%);padding:32px 40px;text-align:center;border-bottom:1px solid rgba(212,160,23,0.3);">
              <p style="margin:0 0 4px;font-size:11px;letter-spacing:4px;text-transform:uppercase;color:#d4a017;">✝ STAND FIRM</p>
              <h1 style="margin:0;font-size:28px;font-weight:800;color:#f5c842;letter-spacing:2px;">PUBLISHING</h1>
            </td>
          </tr>
          <!-- Content -->
          <tr>
            <td style="padding:40px;">
              ${content}
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="padding:24px 40px;border-top:1px solid rgba(255,255,255,0.08);text-align:center;">
              <p style="margin:0;font-size:12px;color:#6b7280;">Biblical truth. Practical wisdom. Eternal impact.</p>
              <p style="margin:8px 0 0;font-size:11px;color:#4b5563;">Stand Firm Publishing • standfirmpublishing.com</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function buildWelcomeHtml(name: string) {
  return emailWrapper(`
    <h2 style="margin:0 0 8px;color:#f5c842;font-size:24px;">Welcome, ${name}! 🙏</h2>
    <p style="margin:0 0 20px;color:#e2e8f0;font-size:15px;line-height:1.7;">
      Thank you for joining the Stand Firm Publishing community. We're so glad you're here.
    </p>
    <p style="margin:0 0 20px;color:#cbd5e1;font-size:14px;line-height:1.7;">
      Explore our collection of faith-strengthening books by <strong style="color:#f5c842;">Andrew D. Umoren</strong> — 
      rooted in Scripture, built on truth, and designed to transform your walk with God.
    </p>
    <div style="margin:28px 0;text-align:center;">
      <a href="${process.env.NEXT_PUBLIC_APP_URL}/books" 
         style="display:inline-block;background:linear-gradient(135deg,#d4a017,#f5c842);color:#0a0f1e;font-weight:700;font-size:14px;letter-spacing:1px;text-decoration:none;padding:14px 32px;border-radius:8px;text-transform:uppercase;">
        ✝ Browse Our Books
      </a>
    </div>
    <p style="margin:0;color:#6b7280;font-size:13px;line-height:1.6;">
      Stand Firm in the Word. Change your world.
    </p>
  `);
}

function buildOrderConfirmedHtml({
  name, orderId, items, total, format, digitalLinks,
}: {
  name: string;
  orderId: string;
  items: { title: string; quantity: number; price: number }[];
  total: number;
  format: string;
  digitalLinks?: { title: string; url: string }[];
}) {
  const itemsHtml = items.map(i => `
    <tr>
      <td style="padding:12px 0;border-bottom:1px solid rgba(255,255,255,0.06);color:#e2e8f0;font-size:14px;">${i.title}</td>
      <td style="padding:12px 0;border-bottom:1px solid rgba(255,255,255,0.06);color:#9ca3af;font-size:14px;text-align:center;">×${i.quantity}</td>
      <td style="padding:12px 0;border-bottom:1px solid rgba(255,255,255,0.06);color:#f5c842;font-size:14px;text-align:right;">£${i.price.toFixed(2)}</td>
    </tr>
  `).join("");

  const digitalSection = digitalLinks?.length ? `
    <div style="margin:24px 0;padding:20px;background:rgba(212,160,23,0.1);border-radius:10px;border:1px solid rgba(212,160,23,0.3);">
      <h3 style="margin:0 0 12px;color:#f5c842;font-size:16px;">📥 Your Digital Downloads</h3>
      ${digitalLinks.map(l => `
        <a href="${l.url}" style="display:block;margin-bottom:8px;color:#93c5fd;font-size:14px;text-decoration:none;">↓ ${l.title}</a>
      `).join("")}
    </div>
  ` : "";

  return emailWrapper(`
    <h2 style="margin:0 0 4px;color:#f5c842;font-size:22px;">Order Confirmed ✅</h2>
    <p style="margin:0 0 24px;color:#9ca3af;font-size:13px;">Order #${orderId.slice(-8).toUpperCase()}</p>
    <p style="margin:0 0 20px;color:#e2e8f0;font-size:15px;">
      Hi <strong style="color:#f5c842;">${name}</strong>, thank you for your order! 
      ${format === "DIGITAL" ? "Your digital download(s) are ready below." : "We'll get your books shipped as soon as possible."}
    </p>
    <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:16px;">
      ${itemsHtml}
    </table>
    <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;">
      <tr>
        <td style="padding:12px 0;color:#e2e8f0;font-size:15px;font-weight:700;">Total</td>
        <td style="padding:12px 0;color:#f5c842;font-size:18px;font-weight:700;text-align:right;">£${total.toFixed(2)}</td>
      </tr>
    </table>
    ${digitalSection}
    <div style="margin:20px 0;padding:16px;background:rgba(255,255,255,0.04);border-radius:8px;">
      <p style="margin:0;color:#9ca3af;font-size:13px;">Format: <strong style="color:#e2e8f0;">${format === "DIGITAL" ? "Digital Download" : "Physical Book"}</strong></p>
    </div>
    <div style="margin:28px 0;text-align:center;">
      <a href="${process.env.NEXT_PUBLIC_APP_URL}/orders/${orderId}" 
         style="display:inline-block;background:linear-gradient(135deg,#d4a017,#f5c842);color:#0a0f1e;font-weight:700;font-size:14px;letter-spacing:1px;text-decoration:none;padding:14px 32px;border-radius:8px;text-transform:uppercase;">
        Track Your Order
      </a>
    </div>
  `);
}

function buildOrderProcessingHtml({ name, orderId, comment }: { name: string; orderId: string; comment?: string }) {
  return emailWrapper(`
    <h2 style="margin:0 0 4px;color:#f5c842;font-size:22px;">Your Order is Being Prepared 📦</h2>
    <p style="margin:0 0 24px;color:#9ca3af;font-size:13px;">Order #${orderId.slice(-8).toUpperCase()}</p>
    <p style="margin:0 0 20px;color:#e2e8f0;font-size:15px;line-height:1.7;">
      Hi <strong style="color:#f5c842;">${name}</strong>! Great news — your order is now being processed and prepared for dispatch.
    </p>
    ${comment ? `
    <div style="margin:20px 0;padding:20px;background:rgba(212,160,23,0.08);border-radius:10px;border-left:3px solid #d4a017;">
      <p style="margin:0 0 4px;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#d4a017;">Message from us</p>
      <p style="margin:0;color:#e2e8f0;font-size:15px;line-height:1.7;">${comment}</p>
    </div>
    ` : ""}
    <div style="margin:28px 0;text-align:center;">
      <a href="${process.env.NEXT_PUBLIC_APP_URL}/orders/${orderId}" 
         style="display:inline-block;background:linear-gradient(135deg,#d4a017,#f5c842);color:#0a0f1e;font-weight:700;font-size:14px;letter-spacing:1px;text-decoration:none;padding:14px 32px;border-radius:8px;text-transform:uppercase;">
        View Order Status
      </a>
    </div>
  `);
}

function buildOrderDeliveredHtml({ name, orderId, comment }: { name: string; orderId: string; comment?: string }) {
  return emailWrapper(`
    <h2 style="margin:0 0 4px;color:#f5c842;font-size:22px;">Your Order Has Arrived! 🎉</h2>
    <p style="margin:0 0 24px;color:#9ca3af;font-size:13px;">Order #${orderId.slice(-8).toUpperCase()}</p>
    <p style="margin:0 0 20px;color:#e2e8f0;font-size:15px;line-height:1.7;">
      Hi <strong style="color:#f5c842;">${name}</strong>! Your order has been delivered. We hope these books strengthen your faith and transform your walk with God.
    </p>
    ${comment ? `
    <div style="margin:20px 0;padding:20px;background:rgba(212,160,23,0.08);border-radius:10px;border-left:3px solid #d4a017;">
      <p style="margin:0 0 4px;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#d4a017;">Note from the author</p>
      <p style="margin:0;color:#e2e8f0;font-size:15px;line-height:1.7;">${comment}</p>
    </div>
    ` : ""}
    <p style="margin:20px 0 0;color:#9ca3af;font-size:14px;line-height:1.7;">
      Blessed reading! If you've been impacted, we'd love to hear from you. <strong style="color:#f5c842;">Stand Firm in the Word. Change your world.</strong>
    </p>
  `);
}
