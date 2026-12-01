import type { Metadata } from "next";
import { Funnel_Sans, Pixelify_Sans, Red_Hat_Mono } from "next/font/google";
import "./globals.css";

// Pixel display type for headings, a mono for UI chrome and code, a clean sans for reading.
const display = Pixelify_Sans({ variable: "--font-pixelify", subsets: ["latin"] });
const mono = Red_Hat_Mono({ variable: "--font-red-hat-mono", subsets: ["latin"] });
const sans = Funnel_Sans({ variable: "--font-funnel-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Debuggr — fix code, ask documents",
  description: "Paste broken code to get it fixed, or upload a document and ask questions answered only from it.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${mono.variable} ${sans.variable} h-full`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
