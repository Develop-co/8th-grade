// Shared by the request proxy and server code. Keep this file dependency-free.

export const SESSION_COOKIE = "tot_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 365; // one year, in seconds
export const NEW_SESSION_HEADER = "x-tot-new-session";

export function newSessionToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function isValidToken(token: string | undefined): token is string {
  return !!token && /^[a-f0-9]{64}$/.test(token);
}

/**
 * Over HTTPS the cookie is `SameSite=None; Secure; Partitioned` so the app also
 * keeps its session when embedded in a preview frame on another site. Mutating
 * endpoints verify the Origin header instead of relying on SameSite for CSRF.
 */
export function sessionCookieOptions(isHttps: boolean) {
  const base = { httpOnly: true, path: "/", maxAge: SESSION_MAX_AGE };
  return isHttps
    ? { ...base, secure: true, sameSite: "none" as const, partitioned: true }
    : { ...base, secure: false, sameSite: "lax" as const };
}
