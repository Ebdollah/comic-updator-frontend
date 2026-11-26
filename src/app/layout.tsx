import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const description =
  "New manhwa and manhua debuts from Vortex Scans, Thunder Scans and Kuaikan, tracked daily with cover backups.";

// Icons, the manifest and the link-preview image are picked up from their
// files in app/ (see scripts/generate-icons.mjs); these fields give the
// preview its absolute URL and text.
export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://comic-updator-frontend.vercel.app"),
  title: "Comic Updator — Live Debut Tracker & Cloud Backup",
  applicationName: "Comic Updator",
  description,
  appleWebApp: { title: "Comics", capable: true, statusBarStyle: "black-translucent" },
  openGraph: {
    type: "website",
    siteName: "Comic Updator",
    title: "Comic Updator",
    description,
  },
  twitter: { card: "summary_large_image", title: "Comic Updator", description },
};

// Colours the browser UI (Android address bar, iOS status bar) to match the page.
export const viewport: Viewport = {
  themeColor: "#090b0e",
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased dark`}
    >
      <body className="min-h-full flex flex-col selection:bg-rose-500/30 selection:text-rose-200">
        {children}
      </body>
    </html>
  );
}
