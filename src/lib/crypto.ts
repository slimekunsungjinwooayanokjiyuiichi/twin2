import {
  randomBytes,
  randomUUID,
  scryptSync,
  timingSafeEqual,
  createHmac,
  createHash,
} from "node:crypto";

export function hashSecret(secret: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(secret, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifySecret(secret: string, stored: string | null): boolean {
  if (!stored) return false;
  const [salt, expectedHex] = stored.split(":");
  if (!salt || !expectedHex) return false;
  const expected = Buffer.from(expectedHex, "hex");
  const actual = scryptSync(secret, salt, 64);
  if (actual.length !== expected.length) return false;
  return timingSafeEqual(actual, expected);
}

export function normalizeName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}

export function randomSlug(): string {
  return `nye-${randomBytes(9).toString("base64url")}`;
}

export function randomReceiptNo(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(6);
  let out = "";
  for (let i = 0; i < 6; i++) out += alphabet[bytes[i] % alphabet.length];
  return out;
}

export function randomCreatorToken(): string {
  return randomBytes(24).toString("base64url");
}

export function newBoxId(): string {
  return randomUUID();
}

function sessionSecret(): string {
  const s = process.env.BOX_SESSION_SECRET;
  if (!s) throw new Error("BOX_SESSION_SECRET is not configured");
  return s;
}

export function hashIp(ip: string): string {
  return createHash("sha256").update(`${ip}:${sessionSecret()}`).digest("hex").slice(0, 32);
}

export function getClientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "0.0.0.0";
}

const UNLOCK_SESSION_TTL_MS = 30 * 60 * 1000;

export function signUnlockSession(slug: string): string {
  const payload = `${slug}.${Date.now() + UNLOCK_SESSION_TTL_MS}`;
  const sig = createHmac("sha256", sessionSecret()).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyUnlockSession(slug: string, token: string | undefined): boolean {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [tSlug, expStr, sig] = parts;
  if (tSlug !== slug) return false;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || Date.now() > exp) return false;
  const expected = createHmac("sha256", sessionSecret()).update(`${tSlug}.${expStr}`).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
