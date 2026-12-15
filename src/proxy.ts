import { NextResponse, type NextRequest } from "next/server";
import {
  NEW_SESSION_HEADER,
  SESSION_COOKIE,
  isValidToken,
  newSessionToken,
  sessionCookieOptions,
} from "@/lib/cookie";

/**
 * Gives every browser an anonymous session token so scans can be saved to a
 * history without forcing sign-up. No database row is created until the
 * visitor actually saves something.
 */
export function proxy(request: NextRequest) {
  const headers = new Headers(request.headers);
  // Never trust this header from the outside.
  headers.delete(NEW_SESSION_HEADER);

  if (isValidToken(request.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.next({ request: { headers } });
  }

  const token = newSessionToken();
  const others = request.cookies
    .getAll()
    .filter((c) => c.name !== SESSION_COOKIE)
    .map((c) => `${c.name}=${c.value}`);
  headers.set("cookie", [...others, `${SESSION_COOKIE}=${token}`].join("; "));
  headers.set(NEW_SESSION_HEADER, "1");

  const forwarded = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const isHttps = forwarded ? forwarded === "https" : request.nextUrl.protocol === "https:";

  const response = NextResponse.next({ request: { headers } });
  response.cookies.set(SESSION_COOKIE, token, sessionCookieOptions(isHttps));
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|manifest.webmanifest|api/health).*)"],
};
