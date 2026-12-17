import "server-only";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, verifySessionToken } from "./auth";

export async function isAdmin(): Promise<boolean> {
  const jar = await cookies();
  return verifySessionToken(jar.get(SESSION_COOKIE)?.value);
}

/**
 * Guard for admin pages and server actions. Middleware already gates
 * /admin, but server actions are POSTable from anywhere, so every action
 * re-checks here rather than trusting the route it was defined on.
 */
export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) redirect("/admin/login");
}

/** For route handlers: returns a 401 Response, or null when authorised. */
export async function adminGuard(request: Request): Promise<Response | null> {
  const cookie = request.headers.get("cookie") ?? "";
  const token = cookie
    .split(/;\s*/)
    .find((c) => c.startsWith(`${SESSION_COOKIE}=`))
    ?.slice(SESSION_COOKIE.length + 1);
  if (!(await verifySessionToken(token ? decodeURIComponent(token) : null))) {
    return Response.json({ error: "Not signed in" }, { status: 401 });
  }
  // Reject cross-site writes. SameSite=Lax already stops the cookie riding
  // along on a cross-site POST; this is the second lock on the door.
  if (request.method !== "GET" && request.method !== "HEAD") {
    const origin = request.headers.get("origin");
    const host = request.headers.get("host");
    if (origin && host && new URL(origin).host !== host) {
      return Response.json({ error: "Cross-site request refused" }, { status: 403 });
    }
  }
  return null;
}

/** Best-effort client IP, for rate limiting only — never stored. */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
}

/** Tiny in-memory fixed-window limiter. Per process, which is fine here. */
const buckets = new Map<string, { count: number; resetAt: number }>();
export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  b.count += 1;
  return b.count <= limit;
}
