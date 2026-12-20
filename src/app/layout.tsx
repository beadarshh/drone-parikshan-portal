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
    "Book drone test sites, the airspace above them and the items you need in a single request.",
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
