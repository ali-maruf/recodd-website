/**
 * Admin session tokens, built on Web Crypto so the same code runs in
 * middleware (edge) and in route handlers / server actions (node).
 *
 * Token: "<expiresAtMs>.<hex HMAC-SHA256(expiresAtMs)>", signed with
 * ADMIN_SECRET (falls back to ADMIN_PASSWORD). Changing either logs
 * everyone out.
 */
export const SESSION_COOKIE = "recodd_admin";
export const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

const enc = new TextEncoder();

function secret(): string | null {
  return process.env.ADMIN_SECRET || process.env.ADMIN_PASSWORD || null;
}

export function adminConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD);
}

async function hmacHex(key: string, message: string): Promise<string> {
  const k = await crypto.subtle.importKey(
    "raw",
    enc.encode(key),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", k, enc.encode(message));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Constant-time string comparison. */
function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function createSessionToken(): Promise<string> {
  const key = secret();
  if (!key) throw new Error("ADMIN_PASSWORD is not set");
  const exp = String(Date.now() + SESSION_TTL_MS);
  return `${exp}.${await hmacHex(key, exp)}`;
}

export async function verifySessionToken(token: string | undefined | null): Promise<boolean> {
  const key = secret();
  if (!key || !token) return false;
  const [exp, sig] = token.split(".");
  if (!exp || !sig || !/^\d+$/.test(exp) || Number(exp) < Date.now()) return false;
  return safeEqual(sig, await hmacHex(key, exp));
}

/**
 * Compare a submitted password without leaking length or position via
 * timing: HMAC both sides with a per-call key, then compare digests.
 */
export async function checkPassword(attempt: string): Promise<boolean> {
  const real = process.env.ADMIN_PASSWORD;
  if (!real) return false;
  const nonce = crypto.randomUUID();
  const [a, b] = await Promise.all([hmacHex(nonce, attempt), hmacHex(nonce, real)]);
  return safeEqual(a, b);
}
