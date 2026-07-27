/**
 * Who may reach /admin.
 *
 * `ADMIN_EMAIL` accepts a comma-separated list, so the shop can have more than
 * one owner without a schema change. Comparison is case-insensitive and
 * whitespace-tolerant, because email addresses get pasted with stray spaces and
 * inconsistent capitalisation.
 *
 * No import from this file may pull in Node-only code — `lib/auth.config.ts`
 * uses it, and that has to stay edge-safe.
 */
export const ADMIN_EMAILS: string[] = (process.env.ADMIN_EMAIL ?? "")
  .split(",")
  .map((entry) => entry.trim().toLowerCase())
  .filter(Boolean);

export function isAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  if (ADMIN_EMAILS.length === 0) return false;
  return ADMIN_EMAILS.includes(email.trim().toLowerCase());
}

/** Recipients for admin notifications (contact form, new subscribers). */
export function adminRecipients(): string[] {
  return ADMIN_EMAILS;
}
