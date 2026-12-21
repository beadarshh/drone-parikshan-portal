import type { Metadata } from "next";
import { Open_Sans, Noto_Sans_Devanagari } from "next/font/google";
import "./globals.css";
import { a11yBootScript } from "@/lib/a11y";
import { site } from "@/config/site";

const openSans = Open_Sans({
  variable: "--font-open-sans",
  subsets: ["latin"],
  display: "swap",
});

const devanagari = Noto_Sans_Devanagari({
  variable: "--font-devanagari",
  subsets: ["devanagari"],
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: site.name, template: `%s | ${site.name}` },
  description:
    "Find a drone testing site and book its pads, runway and items in a single request.",
  // The State Emblem of India, as a dark mark for light browser themes and a white one for dark themes. The browser
  // picks the one that matches its own theme. Safari ignores the theme, so it gets the dark mark on white.
  icons: {
    icon: [
      { url: "/icons/emblem-light-32.png", sizes: "32x32", type: "image/png", media: "(prefers-color-scheme: light)" },
      { url: "/icons/emblem-light-192.png", sizes: "192x192", type: "image/png", media: "(prefers-color-scheme: light)" },
      { url: "/icons/emblem-dark-32.png", sizes: "32x32", type: "image/png", media: "(prefers-color-scheme: dark)" },
      { url: "/icons/emblem-dark-192.png", sizes: "192x192", type: "image/png", media: "(prefers-color-scheme: dark)" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

// The page frame (top bar, header, menu) lives in each route group's own layout:
// (public) for the website, (auth) for login and register, and the dashboards for signed-in users.
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${openSans.variable} ${devanagari.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: a11yBootScript }} />
      </head>
      <body className="flex min-h-screen flex-col">{children}</body>
    </html>
  );
}
