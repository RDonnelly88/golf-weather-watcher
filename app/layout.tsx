import { Analytics } from "@vercel/analytics/next";
import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";

import { Providers } from "@/components/providers";
import { SITE } from "@/lib/site";
import { themeInitScript } from "@/lib/theme";

import "./globals.css";

// Self-hosted at build time by next/font — no runtime request to Google, no
// render-blocking @import, and no third party learning a visitor's IP.
const archivo = Archivo({
  subsets: ["latin"],
  // How wide the letters are as well as how heavy, which is what the big ones are made of
  axes: ["wdth"],
  variable: "--font-archivo",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: "Golf Weather Watcher",
  openGraph: { siteName: "Golf Weather Watcher", type: "website", locale: "en_GB" },
  twitter: { card: "summary_large_image" },
  description: "Score the weather for a round of golf, anywhere, hour by hour.",
};

export const viewport: Viewport = {
  // The top of the sky in each theme, so on a phone it carries on up behind the clock.
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#0c5a9e" },
    { media: "(prefers-color-scheme: dark)", color: "#0a3152" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" className={archivo.variable} suppressHydrationWarning>
      <head>
        {/* Must run before paint — see themeInitScript. */}
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-screen antialiased">
        <Providers>{children}</Providers>
        {/* Counts visits, without cookies. Vercel serves its script, so there's nothing to load anywhere else */}
        {process.env.VERCEL && <Analytics />}
      </body>
    </html>
  );
}
