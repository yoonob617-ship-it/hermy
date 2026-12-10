import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = { title: "헤르미 · 끝까지 따라가는 AI 코치", description: "고민을 오늘의 미션으로 바꾸는 헤르미", manifest: "/manifest.json", icons: { icon: [{ url: "/icon-192.png", sizes: "192x192", type: "image/png" }, { url: "/icon-512.png", sizes: "512x512", type: "image/png" }], apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }] }, appleWebApp: { capable: true, title: "헤르미", statusBarStyle: "default" } };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ko"><body>{children}</body></html>;
}