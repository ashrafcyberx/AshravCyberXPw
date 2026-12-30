import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

// Absolute, fixed production URL: link previews (WhatsApp, Telegram, X) need an absolute og:image.
// Do not fall back to VERCEL_URL — that is a protected, per-deployment address the scrapers cannot open.
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://ashrafcyberx-pw.vercel.app";
const SHARE_TITLE = "Physics Wallah — Ashraf CyberX";
const SHARE_DESC = "Premium batches, lectures, live classes, notes & DPPs for Class 6–12, JEE and NEET — free, in one clean learning app.";
const SHARE_IMAGE = { url: "/og-thumbnail.jpg", width: 1200, height: 675, type: "image/jpeg", alt: "Ashraf CyberX — Education should be free for everyone" };

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SHARE_TITLE, template: "%s" },
  description: SHARE_DESC,
  applicationName: "Ashraf CyberX",
  keywords: ["Ashraf CyberX", "Physics Wallah", "study platform", "lectures", "notes", "JEE", "NEET", "batches", "live class"],
  authors: [{ name: "Ashraf CyberX" }],
  alternates: { canonical: "/" },
  icons: {
    icon: [
      { url: "/favicon.png", type: "image/png", sizes: "any" },
      { url: "/favicon-32.png", type: "image/png", sizes: "32x32" },
    ],
    shortcut: "/favicon.png",
    apple: "/apple-touch-icon.png",
  },
  openGraph: {
    type: "website",
    url: "/",
    siteName: "Ashraf CyberX",
    locale: "en_IN",
    title: SHARE_TITLE,
    description: SHARE_DESC,
    images: [SHARE_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: SHARE_TITLE,
    description: SHARE_DESC,
    images: [{ url: SHARE_IMAGE.url, alt: SHARE_IMAGE.alt }],
  },
};

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: "#4B3DC4",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        {/* Loaded as a stylesheet: next/font/google fails under Turbopack builds. */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@100..900&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" />
      </head>
      <body
        className={`antialiased bg-background text-foreground min-h-screen flex flex-col`}
      >
        <div className="sb-aurora" aria-hidden="true" />
        <div className="sb-grain" aria-hidden="true" />
        {children}
        <Toaster />
      </body>
    </html>
  );
}
