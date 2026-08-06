import { config as loadEnv } from "dotenv";
import { defineConfig } from "prisma/config";

/**
 * Next reads `.env.local`, but `dotenv/config` only looks at `.env` — so the
 * Prisma CLI has to be told explicitly, or `db push` and `studio` run with no
 * connection string. On Vercel neither file exists and the platform injects the
 * variables directly, which makes these calls harmless no-ops.
 */
loadEnv({ path: ".env.local" });
loadEnv();

export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: {
    url: process.env.DIRECT_URL ?? process.env.DATABASE_URL ?? "",
  },
});
