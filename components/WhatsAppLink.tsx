import { WhatsAppIcon } from "./icons";

/** The Docket bot's WhatsApp number (digits with country code), from NEXT_PUBLIC_WHATSAPP_NUMBER. */
export const WHATSAPP_NUMBER = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "").replace(/\D/g, "");

export const whatsappHref = (text = "hi") => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;

/** "Chat on WhatsApp": opens a chat with the Docket bot. Renders nothing when no number is set. */
export default function WhatsAppLink({ className, label = "whatsapp", title = "Chat with Docket on WhatsApp" }: { className?: string; label?: string; title?: string }) {
  if (!WHATSAPP_NUMBER) return null;
  return (
    <a href={whatsappHref()} target="_blank" rel="noopener noreferrer" title={title} className={className}>
      <WhatsAppIcon width={14} height={14} /> <span>{label}</span>
    </a>
  );
}
