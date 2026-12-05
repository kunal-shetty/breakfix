// Per-IP rate limits for the API routes, so nobody can burn through the Groq key.
// Counters live in lib/kv.ts: shared across instances with Upstash, per-process otherwise.

import { kvIncr } from "./kv";

/** Requests allowed per IP per window, by route. */
export const LIMITS = {
  ask: { limit: 30, windowSeconds: 60 },
  overview: { limit: 15, windowSeconds: 60 },
  study: { limit: 10, windowSeconds: 60 },
  extract: { limit: 15, windowSeconds: 60 },
  extractUrl: { limit: 10, windowSeconds: 60 },
  ocr: { limit: 60, windowSeconds: 60 },
  transcribe: { limit: 20, windowSeconds: 60 },
  fix: { limit: 20, windowSeconds: 60 },
  // every AI call from one IP together, per hour
  hourly: { limit: 400, windowSeconds: 3600 },
} as const;

export type LimitName = Exclude<keyof typeof LIMITS, "hourly">;

export function clientIp(request: Request): string {
  const h = request.headers;
  return (
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    h.get("x-real-ip")?.trim() ||
    h.get("cf-connecting-ip")?.trim() ||
    "local"
  );
}

async function hit(bucket: string, name: string, limit: number, windowSeconds: number) {
  const window = Math.floor(Date.now() / 1000 / windowSeconds);
  const count = await kvIncr(`rl:${name}:${bucket}:${window}`, windowSeconds);
  const retryAfter = (window + 1) * windowSeconds - Math.floor(Date.now() / 1000);
  return { ok: count <= limit, retryAfter: Math.max(1, retryAfter) };
}

/**
 * Counts this request against the route's limit and the hourly limit for `bucket` (an IP address, or a
 * WhatsApp number). Returns null when allowed, or the number of seconds to wait.
 */
export async function checkLimit(bucket: string, name: LimitName): Promise<number | null> {
  try {
    const { limit, windowSeconds } = LIMITS[name];
    const route = await hit(bucket, name, limit, windowSeconds);
    if (!route.ok) return route.retryAfter;
    const hourly = await hit(bucket, "all", LIMITS.hourly.limit, LIMITS.hourly.windowSeconds);
    return hourly.ok ? null : hourly.retryAfter;
  } catch (err) {
    // A broken counter store shouldn't take the whole app down.
    console.error("rate limit check failed:", (err as Error).message);
    return null;
  }
}

/** For API routes: a 429 response when the caller is over the limit, otherwise null. */
export async function rateLimit(request: Request, name: LimitName): Promise<Response | null> {
  const wait = await checkLimit(clientIp(request), name);
  if (wait === null) return null;
  return Response.json(
    { error: `Too many requests. Please wait ${wait < 90 ? `${wait} seconds` : `${Math.ceil(wait / 60)} minutes`} and try again.` },
    { status: 429, headers: { "Retry-After": String(wait) } },
  );
}
