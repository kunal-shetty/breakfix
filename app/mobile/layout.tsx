import type { Metadata, Viewport } from "next";
import { FIX_CODE_ENABLED } from "@/lib/features";

export const metadata: Metadata = {
  title: "Docket",
  description: `Ask your documents and get answers quoted word for word.${FIX_CODE_ENABLED ? " Fixes broken code too." : ""}`,
};

// Mobile viewport: draw under the notch and home indicator (pages pad with safe-area insets),
// shrink the layout when the keyboard opens so the composer stays visible, and never block zoom.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4c3b8" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
};

export default function MobileLayout({ children }: LayoutProps<"/mobile">) {
  return children;
}
