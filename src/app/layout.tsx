import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "වචන ක්‍රීඩාව - Word Game",
  description: "A multiplayer word game for Telegram. Fill 6 categories with words starting from a selected letter. Play with friends in real-time!",
  keywords: ["word game", "Telegram", "multiplayer", "Sinhala", "categories", "party game"],
  authors: [{ name: "Word Game Team" }],
  icons: {
    icon: "/logo.svg",
  },
  openGraph: {
    title: "වචන ක්‍රීඩාව - Word Game",
    description: "Multiplayer word game for Telegram",
    type: "website",
  },
  manifest: "/manifest.json",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#1e1e1e" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="si" suppressHydrationWarning>
      <head>
        {/* Telegram WebApp Script */}
        <script src="https://telegram.org/js/telegram-web-app.js" async />
        {/* Sinhala Font */}
        <link 
          href="https://fonts.googleapis.com/css2?family=Noto+Sans+Sinhala:wght@400;500;600;700&display=swap" 
          rel="stylesheet" 
        />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
        style={{ fontFamily: "'Noto Sans Sinhala', 'Geist', sans-serif" }}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}
