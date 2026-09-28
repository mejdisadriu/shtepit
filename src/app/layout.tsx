import type { Metadata, Viewport } from "next";
import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";

import { FloatingActionsRoot } from "@/components/floating-actions/floating-actions-root";
import { Providers } from "@/components/providers";
import { isAiConfigured } from "@/lib/config/integrations";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Shtëpit",
    template: "%s · Shtëpit",
  },
  description: "An AI operating system for real estate.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbfbfa" },
    { media: "(prefers-color-scheme: dark)", color: "#121a18" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${GeistSans.variable} ${GeistMono.variable}`}
    >
      <body>
        <Providers>
          {children}
          <FloatingActionsRoot aiConfigured={isAiConfigured()} />
        </Providers>
      </body>
    </html>
  );
}
