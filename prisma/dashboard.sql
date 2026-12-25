BEGIN;
ALTER TABLE "books"
  ADD COLUMN IF NOT EXISTS "mixamPrintLink" TEXT,
  ADD COLUMN IF NOT EXISTS "mixamHardbackLink" TEXT,
  ADD COLUMN IF NOT EXISTS "amazonLink" TEXT,
  ADD COLUMN IF NOT EXISTS "appleBooksLink" TEXT,
  ADD COLUMN IF NOT EXISTS "googleBooksLink" TEXT,
  ADD COLUMN IF NOT EXISTS "subtitle" TEXT,
  ADD COLUMN IF NOT EXISTS "language" TEXT,
  ADD COLUMN IF NOT EXISTS "releaseBackground" TEXT,
  ADD COLUMN IF NOT EXISTS "extraImages" TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS "visibility" TEXT NOT NULL DEFAULT 'published'
    CHECK ("visibility" IN ('draft','published','archived','deleted'));
CREATE TABLE IF NOT EXISTS categories (id TEXT PRIMARY KEY, name TEXT NOT NULL UNIQUE);
ALTER TABLE categories ADD COLUMN IF NOT EXISTS aliases TEXT[] NOT NULL DEFAULT '{}';
CREATE UNIQUE INDEX IF NOT EXISTS category_normalized ON categories (lower(btrim(name)));
INSERT INTO categories (id,name)
SELECT gen_random_uuid()::text, name FROM (SELECT DISTINCT category AS name FROM books WHERE btrim(category) <> '') legacy
ON CONFLICT DO NOTHING;
CREATE TABLE IF NOT EXISTS book_events (
  id TEXT PRIMARY KEY, "bookId" TEXT NOT NULL, kind TEXT NOT NULL,
  provider TEXT NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS "book_events_bookId_createdAt_idx" ON book_events ("bookId","createdAt");
CREATE TABLE IF NOT EXISTS catalogue_undo (
  id TEXT PRIMARY KEY, actor TEXT NOT NULL, changes JSONB NOT NULL, "expiresAt" TIMESTAMP(3) NOT NULL);
COMMIT;
