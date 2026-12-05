import type { Metadata } from "next";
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

export const metadata: Metadata = {
  title: "MetaClean SEO Studio — Strip AI Metadata & Inject Windows SEO EXIF",
  description:
    "Strip all AI, EXIF, IPTC, XMP, and C2PA metadata from images, auto-generate SEO metadata with Gemini Vision, and inject Windows Explorer-native EXIF properties.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} dark h-full antialiased`}
    >
      <body className="min-h-full bg-zinc-950 text-zinc-100 font-sans selection:bg-emerald-500/30 selection:text-emerald-200 flex flex-col">
        {children}
      </body>
    </html>
  );
}
