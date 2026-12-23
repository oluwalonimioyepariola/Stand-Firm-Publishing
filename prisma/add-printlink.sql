-- Apply once to existing Postgres databases before deploying this version.
ALTER TABLE "books" ADD COLUMN IF NOT EXISTS "mixamPrintLink" TEXT;
