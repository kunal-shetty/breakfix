// Sends a fake incoming WhatsApp text message to the local webhook, exactly like Meta would, so the bot
// can be tried without a phone. With WHATSAPP_TOKEN empty the reply is printed in the `npm run dev` log.
//
//   npm run whatsapp:simulate -- "hello"
//   npm run whatsapp:simulate -- "what is the notice period?"
//
// Uploading documents needs real WhatsApp media, so send files from a phone once the webhook is live.

import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";

// Load .env (only the keys this script needs) without printing anything.
try {
  for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*(WHATSAPP_APP_SECRET|PORT)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
} catch {}

const port = process.env.PORT || 3000;
const text = process.argv.slice(2).join(" ") || "hello";
const from = process.env.WA_FROM || "910000000000";

const body = JSON.stringify({
  object: "whatsapp_business_account",
  entry: [{
    id: "TEST",
    changes: [{
      field: "messages",
      value: {
        messaging_product: "whatsapp",
        metadata: { phone_number_id: "TEST" },
        contacts: [{ wa_id: from, profile: { name: "Test User" } }],
        messages: [{ from, id: "wamid.TEST" + Date.now(), timestamp: String(Math.floor(Date.now() / 1000)), type: "text", text: { body: text } }],
      },
    }],
  }],
});

const headers = { "Content-Type": "application/json" };
if (process.env.WHATSAPP_APP_SECRET) {
  headers["x-hub-signature-256"] = "sha256=" + createHmac("sha256", process.env.WHATSAPP_APP_SECRET).update(body).digest("hex");
}

const res = await fetch(`http://localhost:${port}/api/whatsapp`, { method: "POST", headers, body });
console.log(`Webhook answered ${res.status}. The bot's reply is in the dev server's log.`);
