// Server-only: downloads a public web page or file for "import from a link".
//
// The server fetching URLs on a visitor's behalf is a classic way into private networks (SSRF), so:
// only http/https on the default ports, every address the host resolves to must be public (checked at
// connect time, so DNS rebinding can't swap in a private address after the check), redirects are
// followed by hand and re-checked, and the download is capped in size and time.

import { lookup as dnsLookup } from "node:dns";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import zlib from "node:zlib";
import { MAX_FILE_BYTES } from "./extract";

const TIMEOUT_MS = 15_000;
const MAX_REDIRECTS = 5;

export class FetchUrlError extends Error {}

const blocked = new net.BlockList();
for (const [addr, prefix] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16],
  ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24], ["192.88.99.0", 24], ["192.168.0.0", 16],
  ["198.18.0.0", 15], ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 4], ["240.0.0.0", 4],
] as const) blocked.addSubnet(addr, prefix, "ipv4");
for (const [addr, prefix] of [
  ["::", 128], ["::1", 128], ["64:ff9b::", 96], ["100::", 64], ["2001:db8::", 32], ["fc00::", 7], ["fe80::", 10], ["ff00::", 8],
] as const) blocked.addSubnet(addr, prefix, "ipv6");

export function isPublicAddress(ip: string): boolean {
  const family = net.isIP(ip);
  if (family === 4) return !blocked.check(ip, "ipv4");
  if (family === 6) {
    // IPv4-mapped (::ffff:10.0.0.1) is judged by its IPv4 part.
    const mapped = ip.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i)?.[1];
    if (mapped) return !blocked.check(mapped, "ipv4");
    return !blocked.check(ip, "ipv6");
  }
  return false;
}

/** A dns.lookup that refuses hosts resolving to private, loopback or link-local addresses. */
const safeLookup: net.LookupFunction = (hostname, options, callback) => {
  dnsLookup(hostname, { ...options, all: true }, (err, addresses) => {
    if (err) return callback(err, "", 4);
    const list = addresses as unknown as { address: string; family: number }[];
    if (list.length === 0 || list.some((a) => !isPublicAddress(a.address))) {
      return callback(new FetchUrlError("That address isn't allowed."), "", 4);
    }
    if ((options as { all?: boolean }).all) {
      (callback as unknown as (e: null, a: { address: string; family: number }[]) => void)(null, list);
    } else {
      callback(null, list[0].address, list[0].family);
    }
  });
};

export interface FetchedFile {
  url: string;
  contentType: string;
  body: Buffer;
}

function checkUrl(raw: string): URL {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new FetchUrlError("That doesn't look like a valid link.");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") throw new FetchUrlError("Only http and https links are supported.");
  if (url.port && url.port !== "80" && url.port !== "443") throw new FetchUrlError("Links with a custom port aren't supported.");
  if (url.username || url.password) throw new FetchUrlError("Links with a username or password aren't supported.");
  // Literal IPs skip DNS, so check them here.
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (net.isIP(host) && !isPublicAddress(host)) throw new FetchUrlError("That address isn't allowed.");
  if (/^localhost$|\.localhost$|\.local$|\.internal$/i.test(host)) throw new FetchUrlError("That address isn't allowed.");
  return url;
}

function getOnce(url: URL): Promise<{ status: number; headers: http.IncomingHttpHeaders; body: Buffer }> {
  return new Promise((resolve, reject) => {
    const mod = url.protocol === "https:" ? https : http;
    const req = mod.get(
      url,
      {
        lookup: safeLookup,
        timeout: TIMEOUT_MS,
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; DocketBot/1.0; document import)",
          Accept: "text/html,application/xhtml+xml,application/pdf,text/plain,text/markdown,application/vnd.openxmlformats-officedocument.wordprocessingml.document;q=0.9,*/*;q=0.5",
          "Accept-Encoding": "gzip, deflate, br",
        },
      },
      (res) => {
        const status = res.statusCode ?? 0;
        if (status >= 300 && status < 400) {
          res.resume();
          return resolve({ status, headers: res.headers, body: Buffer.alloc(0) });
        }
        const declared = Number(res.headers["content-length"] ?? 0);
        if (declared > MAX_FILE_BYTES) {
          res.destroy();
          return reject(new FetchUrlError("That file is too large (max 15 MB)."));
        }

        const enc = String(res.headers["content-encoding"] ?? "").toLowerCase();
        const stream =
          enc === "gzip" ? res.pipe(zlib.createGunzip()) :
          enc === "deflate" ? res.pipe(zlib.createInflate()) :
          enc === "br" ? res.pipe(zlib.createBrotliDecompress()) : res;

        const chunks: Buffer[] = [];
        let size = 0;
        stream.on("data", (c: Buffer) => {
          size += c.length;
          if (size > MAX_FILE_BYTES) {
            res.destroy();
            reject(new FetchUrlError("That file is too large (max 15 MB)."));
            return;
          }
          chunks.push(c);
        });
        stream.on("end", () => resolve({ status, headers: res.headers, body: Buffer.concat(chunks) }));
        stream.on("error", (e) => reject(e));
      },
    );
    req.on("timeout", () => req.destroy(new FetchUrlError("The site took too long to respond.")));
    req.on("error", reject);
  });
}

/** Downloads a public URL, following up to five redirects. */
export async function fetchPublicUrl(raw: string): Promise<FetchedFile> {
  let url = checkUrl(raw.trim());
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    let res;
    try {
      res = await getOnce(url);
    } catch (err) {
      if (err instanceof FetchUrlError) throw err;
      throw new FetchUrlError(`Couldn't open that link (${(err as NodeJS.ErrnoException).code ?? (err as Error).message}).`);
    }
    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.location;
      if (!location) throw new FetchUrlError("The link redirected nowhere.");
      url = checkUrl(new URL(location, url).toString());
      continue;
    }
    if (res.status === 401 || res.status === 403) throw new FetchUrlError("That page needs a login, so it can't be imported. Download it and upload the file instead.");
    if (res.status >= 400) throw new FetchUrlError(`The site answered with an error (${res.status}).`);
    return { url: url.toString(), contentType: String(res.headers["content-type"] ?? "").toLowerCase(), body: res.body };
  }
  throw new FetchUrlError("The link redirected too many times.");
}
