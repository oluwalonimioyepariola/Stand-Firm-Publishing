import { PrismaAdapter } from "@auth/prisma-adapter";
import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";

import { authConfig } from "./auth.config";
import { prisma } from "./prisma";
import { credentialsSchema, verifyPassword } from "./password";

class InvalidLogin extends CredentialsSignin {
  code = "credentials";
}

/**
 * The full, Node-only Auth.js instance: adapter, password sign-in and the
 * database-backed token refresh. Route handlers and server components import
 * this. Middleware must not — see `lib/auth.config.ts`.
 */
export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  adapter: PrismaAdapter(prisma),
  providers: [
    ...authConfig.providers,
    Credentials({
      name: "Email and password",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(raw) {
        const parsed = credentialsSchema.safeParse(raw);
        if (!parsed.success) throw new InvalidLogin();

        const { email, password } = parsed.data;
        const user = await prisma.user.findUnique({ where: { email } });

        // Same error either way: never reveal whether an address is registered.
        if (!user?.password) throw new InvalidLogin();

        const ok = await verifyPassword(password, user.password);
        if (!ok) throw new InvalidLogin();

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          image: user.image,
        };
      },
    }),
  ],
  callbacks: {
    ...authConfig.callbacks,
    async jwt({ token, user, trigger, ...rest }) {
      const next = await authConfig.callbacks.jwt({ token, user, trigger, ...rest });

      // Only the Node instance can reach the database, so profile refreshes
      // happen here rather than in the shared config.
      if (trigger === "update" || (next.email && !next.uid)) {
        const dbUser = await prisma.user.findUnique({
          where: { email: next.email as string },
          select: { id: true, name: true, image: true },
        });
        if (dbUser) {
          next.uid = dbUser.id;
          next.name = dbUser.name;
          next.picture = dbUser.image;
        }
      }

      return next;
    },
  },
  events: {
    async createUser({ user }) {
      if (!user.email) return;
      try {
        const { sendWelcomeEmail } = await import("./email");
        await sendWelcomeEmail({ name: user.name || "friend", email: user.email });
      } catch (error) {
        console.error("Failed to send welcome email:", error);
      }
    },
  },
});

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      name?: string | null;
      email?: string | null;
      image?: string | null;
      isAdmin?: boolean;
    };
  }
}

declare module "@auth/core/jwt" {
  interface JWT {
    uid?: string;
    isAdmin?: boolean;
  }
}
