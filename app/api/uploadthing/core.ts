import { createUploadthing, type FileRouter } from "uploadthing/next";
import { UploadThingError } from "uploadthing/server";

import { auth } from "@/lib/auth";

const f = createUploadthing();

export const ourFileRouter = {
  bookCoverUploader: f({
    image: { maxFileSize: "4MB", maxFileCount: 1 },
  })
    .middleware(async () => {
      // Cover uploads write to public storage — admins only.
      const session = await auth();
      const email = session?.user?.email;

      if (!email || !process.env.ADMIN_EMAIL || email !== process.env.ADMIN_EMAIL) {
        throw new UploadThingError("Unauthorized");
      }

      return { uploadedBy: email };
    })
    .onUploadComplete(async ({ metadata, file }) => {
      return { uploadedBy: metadata.uploadedBy, url: file.ufsUrl };
    }),

  /** The ebook itself — PDF/EPUB attached to a book record. */
  bookFileUploader: f({
    pdf: { maxFileSize: "32MB", maxFileCount: 1 },
    "application/epub+zip": { maxFileSize: "32MB", maxFileCount: 1 },
  })
    .middleware(async () => {
      const session = await auth();
      const email = session?.user?.email;

      if (!email || !process.env.ADMIN_EMAIL || email !== process.env.ADMIN_EMAIL) {
        throw new UploadThingError("Unauthorized");
      }

      return { uploadedBy: email };
    })
    .onUploadComplete(async ({ metadata, file }) => {
      return { uploadedBy: metadata.uploadedBy, url: file.ufsUrl };
    }),
} satisfies FileRouter;

export type OurFileRouter = typeof ourFileRouter;
