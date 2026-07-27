import { PrismaAdapter } from "@auth/prisma-adapter";
import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";

import { prisma } from "./prisma";
import { credentialsSchema, verifyPassword } from "./password";

class InvalidLogin extends CredentialsSignin {
  code = "credentials";
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  /**
   * JWT sessions: Auth.js cannot issue database sessions for the Credentials
   * provider, and the site needs email + password alongside Google. The adapter
   * still owns users and linked OAuth accounts.
   */
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 30 },
  trustHost: true,
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      allowDangerousEmailAccountLinking: true,
    }),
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
  pages: {
    signIn: "/auth/signin",
    error: "/auth/error",
    newUser: "/auth/signup",
  },
  callbacks: {
    async jwt({ token, user, trigger }) {
      if (user?.id) token.uid = user.id;

      // Keep name/admin fresh without a database read on every request.
      if (trigger === "update" || (token.email && !token.uid)) {
        const dbUser = await prisma.user.findUnique({
          where: { email: token.email as string },
          select: { id: true, name: true, image: true },
        });
        if (dbUser) {
          token.uid = dbUser.id;
          token.name = dbUser.name;
          token.picture = dbUser.image;
        }
      }

      token.isAdmin =
        !!token.email &&
        !!process.env.ADMIN_EMAIL &&
        token.email === process.env.ADMIN_EMAIL;

      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = (token.uid as string) ?? token.sub ?? "";
        session.user.isAdmin = Boolean(token.isAdmin);
      }
      return session;
    },
    async redirect({ url, baseUrl }) {
      if (url.startsWith("/")) return `${baseUrl}${url}`;
      try {
        if (new URL(url).origin === baseUrl) return url;
      } catch {
        /* fall through */
      }
      return baseUrl;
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
