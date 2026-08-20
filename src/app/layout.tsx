import type { Metadata, Viewport } from "next";
import "@/styles/tokens.css";
import "@/styles/base.css";
import "@/styles/landing.css";
import "@/styles/lab.css";
import "@/styles/builder.css";
import "@/styles/render.css";

export const metadata: Metadata = {
  title: {
    default: "YourPage — Your stage. Your page.",
    template: "%s · YourPage",
  },
  description:
    "YourPage is a mobile-first website builder for DJs, artists, clubs and nightlife businesses. Build a high-impact page with motion, music, events, booking and the tools your audience actually uses.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"),
  openGraph: {
    title: "YourPage — Your stage. Your page.",
    description:
      "A mobile-first page builder for DJs, artists and nightlife. Motion, music, events, booking.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#08080a" },
    { media: "(prefers-color-scheme: light)", color: "#f3f1ee" },
  ],
  width: "device-width",
  initialScale: 1,
};

/** Applies the stored theme before first paint so there is no flash. */
const themeBoot = `(function(){try{var t=localStorage.getItem('yourpage-theme');if(!t){t=window.matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'}document.documentElement.dataset.theme=t}catch(e){document.documentElement.dataset.theme='dark'}})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBoot }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
