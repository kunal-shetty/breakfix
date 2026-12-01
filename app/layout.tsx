import type { Metadata } from "next";
import { Fredoka, Funnel_Sans, Lexend_Exa, Pixelify_Sans, Red_Hat_Mono } from "next/font/google";
import "./globals.css";

// Pixel display type for headings, a mono for UI chrome and code, a clean sans for reading.
const display = Pixelify_Sans({ variable: "--font-pixelify", subsets: ["latin"] });
const mono = Red_Hat_Mono({ variable: "--font-red-hat-mono", subsets: ["latin"] });
const sans = Funnel_Sans({ variable: "--font-funnel-sans", subsets: ["latin"] });
// Rounded bold display for the landing hero headline.
const round = Fredoka({ variable: "--font-fredoka", subsets: ["latin"] });
// Thin, wide geometric capitals for the landing hero headline.
const wide = Lexend_Exa({ variable: "--font-lexend-exa", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Docket · read it, quote it",
  description: "Upload a document and ask questions answered only from it, quoted word for word. Fixes broken code too.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${mono.variable} ${sans.variable} ${round.variable} ${wide.variable} h-full`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
