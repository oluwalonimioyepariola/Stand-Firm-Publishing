import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import NextAuth from "next-auth";

import { authConfig } from "@/lib/auth.config";
import { isAdminEmail } from "@/lib/admin";

// Edge-safe instance: JWT decoding only, no adapter, no Prisma, no bcrypt.
const { auth } = NextAuth(authConfig);

type AuthedRequest = NextRequest & {
  auth: { user?: { email?: string | null; isAdmin?: boolean } } | null;
};

/**
 * `isAdmin` is decided once in the JWT callback (lib/auth.ts) and travels in the
 * token, so the middleware does not depend on the admin list being readable in this
 * runtime. The email comparison is kept as a belt-and-braces fallback.
 */
export default auth((req: AuthedRequest) => {
  const { pathname } = req.nextUrl;
  const user = req.auth?.user;

  const signInTo = (target: string) =>
    NextResponse.redirect(
      new URL(`/auth/signin?callbackUrl=${encodeURIComponent(target)}`, req.url),
    );

  if (pathname.startsWith("/admin")) {
    if (!user) return signInTo(pathname + req.nextUrl.search);

    const isAdmin = user.isAdmin === true || isAdminEmail(user.email);
    if (!isAdmin) return NextResponse.redirect(new URL("/", req.url));
  }

  if (
    pathname.startsWith("/orders") ||
    pathname.startsWith("/account") ||
    pathname === "/checkout"
  ) {
    if (!user) return signInTo(pathname + req.nextUrl.search);
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/admin/:path*", "/orders/:path*", "/account/:path*", "/checkout"],
};
