// Small key-value store for server state: rate-limit counters and WhatsApp chats.
//
// With UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN set it uses Upstash Redis (over HTTPS, no
// extra package), so state is shared by every server instance and survives restarts. Without them it
// keeps everything in this process's memory: fine for `npm run dev` or one long-running server, but on
// serverless hosts each instance has its own memory and it is lost when the instance stops.

type Entry = { value: string; expires: number };
// On globalThis, so every route bundle (and dev-mode reloads) share one store instead of each module copy
// keeping its own counters.
const g = globalThis as typeof globalThis & { __docketKv?: Map<string, Entry> };
const memory = (g.__docketKv ??= new Map<string, Entry>());

function upstash(): { url: string; token: string } | null {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  return url && token ? { url: url.replace(/\/$/, ""), token } : null;
}

export const usesSharedStore = () => upstash() !== null;

async function redis(commands: (string | number)[][]): Promise<unknown[]> {
  const cfg = upstash()!;
  const res = await fetch(`${cfg.url}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${cfg.token}`, "Content-Type": "application/json" },
    body: JSON.stringify(commands),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Upstash error ${res.status}`);
  const out = (await res.json()) as { result?: unknown; error?: string }[];
  return out.map((r) => {
    if (r.error) throw new Error(`Upstash: ${r.error}`);
    return r.result;
  });
}

function memGet(key: string): string | null {
  const e = memory.get(key);
  if (!e) return null;
  if (e.expires <= Date.now()) {
    memory.delete(key);
    return null;
  }
  return e.value;
}

function memSweep() {
  // Keep the map from growing without bound on a long-running server.
  if (memory.size < 5_000) return;
  const now = Date.now();
  for (const [k, e] of memory) if (e.expires <= now) memory.delete(k);
}

export async function kvGet<T>(key: string): Promise<T | null> {
  const raw = upstash() ? ((await redis([["GET", key]]))[0] as string | null) : memGet(key);
  if (raw == null) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export async function kvSet(key: string, value: unknown, ttlSeconds: number): Promise<void> {
  const raw = JSON.stringify(value);
  if (upstash()) {
    await redis([["SET", key, raw, "EX", ttlSeconds]]);
    return;
  }
  memSweep();
  memory.set(key, { value: raw, expires: Date.now() + ttlSeconds * 1000 });
}

export async function kvDel(key: string): Promise<void> {
  if (upstash()) await redis([["DEL", key]]);
  else memory.delete(key);
}

/** Sets the key only if it doesn't exist yet. Returns true if this call set it. */
export async function kvSetOnce(key: string, ttlSeconds: number): Promise<boolean> {
  if (upstash()) return (await redis([["SET", key, "1", "NX", "EX", ttlSeconds]]))[0] === "OK";
  if (memGet(key) !== null) return false;
  memSweep();
  memory.set(key, { value: "1", expires: Date.now() + ttlSeconds * 1000 });
  return true;
}

/** Adds one to a counter that expires `ttlSeconds` after it is first created. Returns the new count. */
export async function kvIncr(key: string, ttlSeconds: number): Promise<number> {
  if (upstash()) {
    const [n] = await redis([["INCR", key], ["EXPIRE", key, ttlSeconds, "NX"]]);
    return Number(n);
  }
  const current = memGet(key);
  const n = (current ? Number(current) : 0) + 1;
  const expires = current ? memory.get(key)!.expires : Date.now() + ttlSeconds * 1000;
  memSweep();
  memory.set(key, { value: String(n), expires });
  return n;
}
