import NextAuth from "next-auth";
import { authConfig } from "./auth.config";

const { auth } = NextAuth(authConfig);

export default auth((req) => {
  const { nextUrl } = req;
  const isLoggedIn = !!req.auth;
  const role = req.auth?.user?.role;
  const path = nextUrl.pathname;
  const desktopMode = (process.env as Record<string, string | undefined>)["SELLERCTRL_DESKTOP"] === "1";
  const isDesktopAuthPage = path === "/desktop/login" || path === "/desktop/setup";
  const isDesktopHealth = path === "/api/desktop/health";

  const isPublic =
    path === "/" ||
    path.startsWith("/login") ||
    path.startsWith("/api/auth") ||
    (desktopMode && (isDesktopAuthPage || isDesktopHealth)) ||
    path.startsWith("/api/scrape") ||
    path.startsWith("/_next") ||
    path.startsWith("/brand");

  if (!isLoggedIn && !isPublic) {
    const loginPath = desktopMode && path.startsWith("/desktop") ? "/desktop/login" : "/login";
    const url = new URL(loginPath, nextUrl);
    url.searchParams.set("callbackUrl", path);
    return Response.redirect(url);
  }

  if (isLoggedIn) {
    if (desktopMode && isDesktopAuthPage) {
      return Response.redirect(new URL("/desktop", nextUrl));
    }
    const isClient = role === "client";
    const onPortal = path.startsWith("/portal");

    if (isClient && !onPortal && !isPublic) {
      return Response.redirect(new URL("/portal", nextUrl));
    }
    if (!isClient && onPortal) {
      return Response.redirect(new URL("/dashboard", nextUrl));
    }
    if (path.startsWith("/login")) {
      const isPartnerPage = path.startsWith("/login/partner") || path.startsWith("/login/client");
      const matchesAudience = isPartnerPage ? isClient : !isClient;
      if (matchesAudience) {
        return Response.redirect(new URL(isClient ? "/portal" : "/dashboard", nextUrl));
      }
    }
  }

  return undefined;
});

export const config = {
  matcher: ["/((?!api/auth|_next/static|_next/image|favicon.ico|brand).*)"],
};
