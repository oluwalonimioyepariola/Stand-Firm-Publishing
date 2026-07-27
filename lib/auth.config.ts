import type { NextAuthConfig } from "next-auth";
import Google from "next-auth/providers/google";

/**
 * The edge-safe half of the Auth.js setup.
 *
 * Middleware runs in the Edge runtime, where the bundle is capped (1 MB on
 * Vercel's Hobby plan). Importing the full config pulled in Prisma, the Prisma
 * adapter and bcrypt and blew straight past it, so anything Node-only —
 * the adapter, the Credentials provider, database lookups — lives in
 * `lib/auth.ts` instead. This file must stay free of those imports.
 *
 * Sessions are JWTs, so the middleware only has to decode a cookie; it never
 * needs the database.
 */
export const authConfig = {
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 30 },
  trustHost: true,
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      allowDangerousEmailAccountLinking: true,
    }),
  ],
  pages: {
    signIn: "/auth/signin",
    error: "/auth/error",
    newUser: "/auth/signup",
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user?.id) token.uid = user.id;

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
        /* not a valid absolute URL — fall through */
      }
      return baseUrl;
    },
  },
} satisfies NextAuthConfig;
