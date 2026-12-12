import crypto from "crypto";
import { cookies } from "next/headers";

export const AUTH_COOKIE_NAME = "arena_auth_session";

function getAppPassword(): string {
  return process.env.APP_PASSWORD || "arena2026";
}

function getSigningSecret(): string {
  return process.env.AUTH_SECRET || `lol-arena-secret-${getAppPassword()}`;
}

export function createSessionToken(): string {
  const payload = `authenticated:${getAppPassword()}`;
  return crypto
    .createHmac("sha256", getSigningSecret())
    .update(payload)
    .digest("hex");
}

export function verifyPassword(input: string): boolean {
  const expected = getAppPassword();
  const a = Buffer.from(input.trim());
  const b = Buffer.from(expected.trim());
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function verifySessionToken(token: string | undefined): boolean {
  if (!token) return false;
  const expected = createSessionToken();
  const a = Buffer.from(token);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function isAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}
