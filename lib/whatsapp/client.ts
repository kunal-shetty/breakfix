// Server-only client for the WhatsApp Cloud API (Meta Graph API).
// With WHATSAPP_TOKEN empty (or WHATSAPP_DRY_RUN=true) nothing is sent: outgoing messages are logged,
// which is how the bot is tried locally with scripts/whatsapp-simulate.mjs.

const env = () => ({
  token: process.env.WHATSAPP_TOKEN?.trim() ?? "",
  phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID?.trim() ?? "",
  graphVersion: process.env.WHATSAPP_GRAPH_VERSION?.trim() || "v23.0",
});

export const isDryRun = () => process.env.WHATSAPP_DRY_RUN === "true" || !env().token;

/** WhatsApp's limit for one text message. */
export const MAX_TEXT = 4096;

export class WhatsAppError extends Error {
  constructor(message: string, public readonly status: number, public readonly code?: number) {
    super(message);
  }
}

async function callApi(body: Record<string, unknown>): Promise<unknown> {
  const { token, phoneNumberId, graphVersion } = env();
  if (isDryRun()) {
    console.log("[whatsapp dry run] would send:", JSON.stringify(body).slice(0, 2000));
    return { dryRun: true };
  }
  const res = await fetch(`https://graph.facebook.com/${graphVersion}/${phoneNumberId}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", ...body }),
  });
  const data = (await res.json().catch(() => ({}))) as { error?: { message?: string; code?: number } };
  if (!res.ok) throw new WhatsAppError(data?.error?.message || `WhatsApp API error ${res.status}`, res.status, data?.error?.code);
  return data;
}

/** Splits long text on paragraph or line breaks so each part fits in one message. */
export function splitMessage(text: string, max = MAX_TEXT): string[] {
  const parts: string[] = [];
  let rest = text.trim();
  while (rest.length > max) {
    let cut = rest.lastIndexOf("\n\n", max);
    if (cut < max / 2) cut = rest.lastIndexOf("\n", max);
    if (cut < max / 2) cut = rest.lastIndexOf(" ", max);
    if (cut < max / 2) cut = max;
    parts.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest) parts.push(rest);
  return parts;
}

/** Sends a text message (in parts if it is long). Only works within 24h of the user's last message. */
export async function sendText(to: string, text: string): Promise<void> {
  for (const part of splitMessage(text)) {
    await callApi({ recipient_type: "individual", to, type: "text", text: { preview_url: false, body: part } });
  }
}

/** Blue ticks and a "typing…" indicator while the bot works. Never fails the reply. */
export async function markReadWithTyping(messageId: string): Promise<void> {
  try {
    await callApi({ status: "read", message_id: messageId, typing_indicator: { type: "text" } });
  } catch (err) {
    console.warn("whatsapp: markRead failed (non-fatal):", (err as Error).message);
  }
}

export interface Media {
  data: Uint8Array;
  mimeType: string;
}

/** Downloads a file the user sent (document, photo or voice note). */
export async function downloadMedia(mediaId: string, maxBytes: number): Promise<Media> {
  const { token, graphVersion } = env();
  if (isDryRun()) throw new WhatsAppError("Media can't be downloaded in dry-run mode (no WHATSAPP_TOKEN).", 400);

  const metaRes = await fetch(`https://graph.facebook.com/${graphVersion}/${encodeURIComponent(mediaId)}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const meta = (await metaRes.json().catch(() => ({}))) as { url?: string; mime_type?: string; file_size?: number };
  if (!metaRes.ok || !meta.url) throw new WhatsAppError("Couldn't find that file on WhatsApp.", metaRes.status);
  if ((meta.file_size ?? 0) > maxBytes) throw new WhatsAppError("too large", 413);

  // Media URLs are on Meta's CDN and need the same token.
  const fileRes = await fetch(meta.url, { headers: { Authorization: `Bearer ${token}` } });
  if (!fileRes.ok) throw new WhatsAppError("Couldn't download that file from WhatsApp.", fileRes.status);
  const data = new Uint8Array(await fileRes.arrayBuffer());
  if (data.byteLength > maxBytes) throw new WhatsAppError("too large", 413);
  return { data, mimeType: meta.mime_type ?? fileRes.headers.get("content-type") ?? "" };
}
