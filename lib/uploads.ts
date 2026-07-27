import { UTApi } from "uploadthing/server";

/**
 * Housekeeping for UploadThing storage.
 *
 * Covers are disposable: when one is replaced or the book is removed, the old
 * file is deleted so storage doesn't fill with orphans. Ebook files are NOT
 * touched — customers who have already been sent a download hold that exact
 * URL, and deleting it would break their copy.
 */

let client: UTApi | null = null;

function api(): UTApi | null {
  if (!process.env.UPLOADTHING_TOKEN) return null;
  if (!client) client = new UTApi();
  return client;
}

const UPLOADTHING_HOSTS = /(^|\.)(utfs\.io|ufs\.sh)$/i;

/**
 * Pulls the file key out of an UploadThing URL. Handles the current
 * `https://<app-id>.ufs.sh/f/<key>` form, the legacy `https://utfs.io/f/<key>`,
 * and `https://utfs.io/a/<app-id>/<key>`. Returns null for anything hosted
 * elsewhere, so a hand-pasted Drive link is never treated as ours.
 */
export function uploadThingKey(url?: string | null): string | null {
  const raw = url?.trim();
  if (!raw) return null;

  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    return null;
  }

  if (!UPLOADTHING_HOSTS.test(parsed.hostname)) return null;

  const segments = parsed.pathname.split("/").filter(Boolean);
  if (segments[0] === "f" && segments[1]) return segments[1];
  if (segments[0] === "a" && segments[2]) return segments[2];

  return null;
}

/**
 * Deletes a file we host. Never throws: losing a stray file is not worth
 * failing an admin's save over, so problems are logged and swallowed.
 */
export async function deleteUploadedFile(url?: string | null): Promise<boolean> {
  const key = uploadThingKey(url);
  if (!key) return false;

  const utapi = api();
  if (!utapi) return false;

  try {
    await utapi.deleteFiles([key]);
    return true;
  } catch (error) {
    console.error("UploadThing delete failed for key", key, error);
    return false;
  }
}

/** Deletes the previous cover when it has genuinely been swapped out. */
export async function deleteReplacedCover(
  previous?: string | null,
  next?: string | null,
): Promise<void> {
  const before = previous?.trim();
  const after = next?.trim();
  if (!before || before === after) return;
  await deleteUploadedFile(before);
}
