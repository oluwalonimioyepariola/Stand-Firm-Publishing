import { PrismaClient } from "@prisma/client";
import { PrismaNeon } from "@prisma/adapter-neon";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

/**
 * Prisma 7 refuses to construct a client without a driver adapter, so the old
 * "no DATABASE_URL, build it bare" fallback threw during `next build` while
 * Next collected route data.
 *
 * The client is therefore created lazily, on first property access. Importing
 * this module — which every route does — costs nothing and needs no
 * environment, so a build never touches the database. The first real query
 * builds the client, and a missing DATABASE_URL surfaces then, where the
 * `safe()` wrappers in lib/queries.ts can degrade to an empty state instead of
 * taking the page down.
 */
function createPrismaClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error(
      "DATABASE_URL is not set. Add it to the environment before querying the database.",
    );
  }

  return new PrismaClient({
    adapter: new PrismaNeon({ connectionString }),
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });
}

function getPrismaClient(): PrismaClient {
  if (!globalForPrisma.prisma) {
    const client = createPrismaClient();
    // Reused across hot reloads in development, and across warm invocations of
    // the same serverless instance in production.
    globalForPrisma.prisma = client;
  }
  return globalForPrisma.prisma;
}

export const prisma: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, property, receiver) {
    const client = getPrismaClient();
    const value = Reflect.get(client, property, receiver);
    return typeof value === "function" ? value.bind(client) : value;
  },
  has(_target, property) {
    return property in getPrismaClient();
  },
  getPrototypeOf() {
    return Object.getPrototypeOf(getPrismaClient());
  },
});
