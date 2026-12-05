import { createHmac, timingSafeEqual } from "node:crypto";
import { after, type NextRequest } from "next/server";
import { handleIncoming, type IncomingMessage } from "@/lib/whatsapp/bot";

// WhatsApp Cloud API webhook. In Meta's dashboard (WhatsApp → Configuration) set the callback URL to
// https://<your site>/api/whatsapp, the verify token to WHATSAPP_VERIFY_TOKEN, and subscribe to "messages".

export const maxDuration = 60;

/** Meta calls this once with a challenge when the webhook URL is saved. */
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams;
  const expected = process.env.WHATSAPP_VERIFY_TOKEN?.trim();
  if (expected && q.get("hub.mode") === "subscribe" && q.get("hub.verify_token") === expected) {
    return new Response(q.get("hub.challenge") ?? "", { status: 200, headers: { "Content-Type": "text/plain" } });
  }
  console.warn("whatsapp: webhook verification failed (verify token mismatch or not set)");
  return new Response("Forbidden", { status: 403 });
}

function validSignature(raw: string, header: string | null): boolean {
  const secret = process.env.WHATSAPP_APP_SECRET?.trim();
  if (!secret) return true; // not configured: skipped (set it in production)
  const expected = "sha256=" + createHmac("sha256", secret).update(raw).digest("hex");
  const a = Buffer.from(header ?? "");
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

interface WebhookBody {
  object?: string;
  entry?: {
    changes?: {
      value?: {
        messages?: IncomingMessage[];
        statuses?: { status?: string; recipient_id?: string; errors?: { title?: string; error_data?: { details?: string } }[] }[];
      };
    }[];
  }[];
}

export async function POST(request: Request) {
  const raw = await request.text();
  if (!validSignature(raw, request.headers.get("x-hub-signature-256"))) {
    console.warn("whatsapp: rejected webhook with a bad signature");
    return new Response("Unauthorized", { status: 401 });
  }

  let body: WebhookBody;
  try {
    body = JSON.parse(raw);
  } catch {
    return new Response("Bad Request", { status: 400 });
  }
  if (body.object !== "whatsapp_business_account") return new Response("OK");

  const messages: IncomingMessage[] = [];
  for (const entry of body.entry ?? []) {
    for (const change of entry.changes ?? []) {
      for (const m of change.value?.messages ?? []) if (m?.id && m?.from) messages.push(m);
      for (const s of change.value?.statuses ?? []) {
        if (s.status === "failed") {
          const e = s.errors?.[0];
          console.warn(`whatsapp: delivery failed to ${s.recipient_id}: ${e?.title ?? ""} ${e?.error_data?.details ?? ""}`);
        }
      }
    }
  }

  // Answer Meta at once (it retries slow webhooks, which would duplicate replies) and reply afterwards.
  after(async () => {
    for (const m of messages) await handleIncoming(m);
  });
  return new Response("OK");
}
