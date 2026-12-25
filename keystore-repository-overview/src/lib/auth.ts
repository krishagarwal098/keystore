import "server-only";
import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { and, eq, gt, lt } from "drizzle-orm";
import { cookies, headers } from "next/headers";
import { db } from "@/db";
import { owner, sessions } from "@/db/schema";

const COOKIE = "klink_owner";
const DAYS = 14;
const sha = (s: string) => createHash("sha256").update(s).digest("hex");

export function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
}

export function checkPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const expected = Buffer.from(hash, "hex");
  const actual = scryptSync(password, salt, 64);
  return expected.length === actual.length && timingSafeEqual(actual, expected);
}

/** When ADMIN_SETUP_KEY is set, whoever creates the owner password must know it. */
export const setupKeyRequired = () => !!process.env.ADMIN_SETUP_KEY;
export function checkSetupKey(given: string) {
  const want = process.env.ADMIN_SETUP_KEY;
  if (!want) return true;
  const a = createHash("sha256").update(given).digest();
  const b = createHash("sha256").update(want).digest();
  return timingSafeEqual(a, b);
}

export async function getOwner() {
  const [row] = await db.select().from(owner).where(eq(owner.id, 1));
  return row;
}

export async function startSession() {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + DAYS * 864e5);
  await db.delete(sessions).where(lt(sessions.expiresAt, new Date())).catch(() => {});
  await db.insert(sessions).values({ tokenHash: sha(token), expiresAt });
  const https = (await headers()).get("x-forwarded-proto")?.startsWith("https") ?? false;
  // "none" keeps login working inside embedded previews; Next checks Origin on every server action.
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, secure: https, sameSite: https ? "none" : "lax", path: "/", expires: expiresAt,
  });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await db.delete(sessions).where(eq(sessions.tokenHash, sha(token)));
  jar.delete(COOKIE);
}

export async function isOwner() {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return false;
  const [row] = await db
    .select({ t: sessions.tokenHash })
    .from(sessions)
    .where(and(eq(sessions.tokenHash, sha(token)), gt(sessions.expiresAt, new Date())));
  return !!row;
}
