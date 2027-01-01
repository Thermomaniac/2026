import type { Metadata, Viewport } from "next";
import { Anybody, Instrument_Sans, Martian_Mono } from "next/font/google";
import type { ReactNode } from "react";
import { IntroGate } from "@/components/intro/Intro";
import "./globals.css";

const display = Anybody({ subsets: ["latin"], axes: ["wdth"], variable: "--display" });
const sans = Instrument_Sans({ subsets: ["latin"], axes: ["wdth"], variable: "--sans" });
const mono = Martian_Mono({ subsets: ["latin"], variable: "--mono" });

const title = "2026 in data", description = "This year felt like a tornado. See what happened in 2026, in clear charts with sources, and what forecasters expect in 2027.";
export const metadata: Metadata = {
  title, description,
  openGraph: { title, description, type: "article", locale: "en_US", siteName: title },
  twitter: { card: "summary_large_image", title, description },
};

/** Draws under the notch and the home indicator, which is what makes env(safe-area-inset-*) real. Every edge adds them back. */
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

/** Picks the moving or the plain page before the first paint, so nothing jumps. */
const choose = `(function(){var q=matchMedia("(prefers-reduced-motion: reduce)"),on=!q.matches,d=document.documentElement.dataset;
d.motion=on?"on":"off";q.addEventListener("change",function(){d.motion=q.matches?"off":"on"});d.stage=on&&"WebGL2RenderingContext" in window&&innerHeight>=480&&location.pathname==="/"?"on":"off"})()`;

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <head><IntroGate /></head>
      <body>
        <script dangerouslySetInnerHTML={{ __html: choose }} />
        {children}
      </body>
    </html>
  );
}
