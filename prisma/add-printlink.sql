-- Safe to repeat if the paperback column was added earlier.
ALTER TABLE "books"
  ADD COLUMN IF NOT EXISTS "mixamPrintLink" TEXT,
  ADD COLUMN IF NOT EXISTS "mixamHardbackLink" TEXT,
  ADD COLUMN IF NOT EXISTS "amazonLink" TEXT,
  ADD COLUMN IF NOT EXISTS "appleBooksLink" TEXT,
  ADD COLUMN IF NOT EXISTS "googleBooksLink" TEXT;
