import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { and, eq, gt } from "drizzle-orm";
import { db } from "@/db";
import { sessions, users } from "@/db/schema";
import {
  NEW_SESSION_HEADER,
  SESSION_COOKIE,
  SESSION_MAX_AGE,
  isValidToken,
  newSessionToken,
  sessionCookieOptions,
} from "@/lib/cookie";

const scryptAsync = promisify(scrypt) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;

export interface CurrentUser {
  id: string;
  email: string | null;
  displayName: string | null;
  isGuest: boolean;
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

async function isHttps(): Promise<boolean> {
  const h = await headers();
  return (h.get("x-forwarded-proto") ?? "").split(",")[0].trim() === "https";
}

/**
 * True when the browser did not send our session cookie with this request
 * (the proxy had to mint one). On an API call that means cookies are being
 * blocked, so nothing we save could ever be shown back to this visitor.
 */
export async function cookiesBlocked(): Promise<boolean> {
  return (await headers()).get(NEW_SESSION_HEADER) === "1";
}

/** The signed-in or guest user for this request, or null if nothing is saved yet. */
export const getUser = cache(async (): Promise<CurrentUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!isValidToken(token)) return null;
  const rows = await db
    .select({ id: users.id, email: users.email, displayName: users.displayName })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.tokenHash, hashToken(token)), gt(sessions.expiresAt, new Date())))
    .limit(1);
  const row = rows[0];
  return row ? { ...row, isGuest: !row.email } : null;
});

function expiry(): Date {
  return new Date(Date.now() + SESSION_MAX_AGE * 1000);
}

/**
 * Returns the current user, creating a guest record on first write.
 * Only call from Server Actions and Route Handlers (it may set a cookie).
 */
export async function ensureUser(): Promise<CurrentUser> {
  const existing = await getUser();
  if (existing) return existing;

  const jar = await cookies();
  let token = jar.get(SESSION_COOKIE)?.value;
  if (!isValidToken(token)) {
    token = newSessionToken();
    jar.set(SESSION_COOKIE, token, sessionCookieOptions(await isHttps()));
  }
  const [created] = await db.insert(users).values({}).returning({ id: users.id });
  await db
    .insert(sessions)
    .values({ tokenHash: hashToken(token), userId: created.id, expiresAt: expiry() })
    .onConflictDoUpdate({
      target: sessions.tokenHash,
      set: { userId: created.id, expiresAt: expiry() },
    });
  return { id: created.id, email: null, displayName: null, isGuest: true };
}

/** Drops the current session (if any) and issues a brand-new token for `userId`. */
export async function startSession(userId: string | null): Promise<void> {
  const jar = await cookies();
  const old = jar.get(SESSION_COOKIE)?.value;
  if (isValidToken(old)) {
    await db.delete(sessions).where(eq(sessions.tokenHash, hashToken(old)));
  }
  const token = newSessionToken();
  if (userId) {
    await db.insert(sessions).values({ tokenHash: hashToken(token), userId, expiresAt: expiry() });
  }
  jar.set(SESSION_COOKIE, token, sessionCookieOptions(await isHttps()));
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scryptAsync(password, salt, 64);
  return `scrypt$${salt.toString("hex")}$${key.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string | null): Promise<boolean> {
  if (!stored) return false;
  const [scheme, saltHex, keyHex] = stored.split("$");
  if (scheme !== "scrypt" || !saltHex || !keyHex) return false;
  const expected = Buffer.from(keyHex, "hex");
  const actual = await scryptAsync(password, Buffer.from(saltHex, "hex"), expected.length);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

/** CSRF guard for Route Handlers (Server Actions get this check from Next.js). */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true; // Browsers always send Origin on cross-site POSTs.
  const host =
    request.headers.get("x-forwarded-host")?.split(",")[0]?.trim() ?? request.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
