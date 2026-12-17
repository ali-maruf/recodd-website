import type { Viewport } from "next";
import {
  Archivo_Black,
  Inter_Tight,
  JetBrains_Mono,
  Pixelify_Sans,
  Silkscreen,
} from "next/font/google";
import "./globals.css";
import SoundBridge from "@/components/SoundBridge";
import { MODE_SCRIPT } from "@/lib/mode";

const pixelify = Pixelify_Sans({
  subsets: ["latin"],
  // Only the weights the design uses: a variable font would ship them all.
  weight: ["400", "700"],
  variable: "--font-pixelify",
  display: "swap",
});
const silkscreen = Silkscreen({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-silkscreen",
  display: "swap",
});
const archivoBlack = Archivo_Black({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-archivo-black",
  display: "swap",
});
const interTight = Inter_Tight({
  subsets: ["latin"],
  weight: ["400", "600"],
  variable: "--font-inter-tight",
  display: "swap",
});
const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#0A0A0A",
};

/**
 * Root: document, fonts, tokens. Nothing else — the public site's chrome
 * lives in app/(site)/layout.tsx and the admin's in app/admin.
 */
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en-AU"
      className={`${pixelify.variable} ${silkscreen.variable} ${archivoBlack.variable} ${interTight.variable} ${jetbrains.variable}`}
      // data-mode is set by the inline script before React loads.
      suppressHydrationWarning
    >
      <head>
        {/* Day or night, decided before the first paint (lib/mode.ts). */}
        <script dangerouslySetInnerHTML={{ __html: MODE_SCRIPT }} />
      </head>
      <body>
        {children}
        <SoundBridge />
      </body>
    </html>
  );
}
