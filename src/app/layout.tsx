import type { Metadata } from "next";
import { Inter, Geist_Mono } from "next/font/google";
import { Footer } from "@/components/Footer";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "MetaClean Studio — Strip AI Traces, Ship Clean SEO Images",
  description:
    "Strip all AI, EXIF, IPTC, XMP, and C2PA metadata from images, auto-generate SEO metadata with Gemini Vision, and inject Windows Explorer-native UTF-16LE EXIF properties.",
};

const themeInitScript = `
(function() {
  try {
    var stored = localStorage.getItem("metaclean-theme");
    var isDark = stored ? stored === "dark" : true;
    if (isDark) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  } catch (e) {
    document.documentElement.classList.add("dark");
  }
})();
`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${geistMono.variable} dark h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-full bg-[#f8fafc] dark:bg-[#07080a] text-[#0f172a] dark:text-white font-sans selection:bg-sky-200 selection:text-sky-950 dark:selection:bg-sky-400/30 dark:selection:text-sky-100 flex flex-col transition-colors duration-200">
        <div className="flex-1 flex flex-col">{children}</div>
        <Footer />
      </body>
    </html>
  );
}
