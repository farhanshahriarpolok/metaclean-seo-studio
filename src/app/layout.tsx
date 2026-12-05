import type { Metadata } from "next";
import { Inter, Geist_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "MetaClean Studio — Strip AI Metadata & Inject Windows SEO EXIF",
  description:
    "Strip all AI, EXIF, IPTC, XMP, and C2PA metadata from images, auto-generate SEO metadata with Gemini Vision, and inject Windows Explorer-native EXIF properties.",
};

const themeInitScript = `
(function() {
  try {
    var stored = localStorage.getItem("metaclean-theme");
    var prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    var isDark = stored ? stored === "dark" : prefersDark;
    if (isDark) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-full bg-[#f8fafc] dark:bg-[#0b0f17] text-[#0f172a] dark:text-[#f8fafc] font-sans selection:bg-sky-100 selection:text-sky-900 dark:selection:bg-sky-400/25 dark:selection:text-sky-200 flex flex-col transition-colors duration-150">
        {children}
      </body>
    </html>
  );
}
