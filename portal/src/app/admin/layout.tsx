import type { Metadata, Viewport } from "next";
import { siteName } from "@/lib/site";
import "../globals.css";

export const metadata: Metadata = {
  title: `Panel | ${siteName}`,
  robots: { index: false, follow: false },
  manifest: "/admin/manifest.webmanifest",
  appleWebApp: { capable: true, title: siteName, statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = { themeColor: "#0a1a33", width: "device-width", initialScale: 1 };

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <html lang="pl" className="h-full antialiased">
      <body className="min-h-full bg-steel-50 font-sans text-steel-800">{children}</body>
    </html>
  );
}
