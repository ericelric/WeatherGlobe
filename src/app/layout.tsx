import type { Metadata, Viewport } from "next";
import { Geist, Play } from "next/font/google";
import "./globals.css";

const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });
const play = Play({ variable: "--font-play", weight: "700", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Weather Globe",
  description: "Current weather around the world on an interactive 3D globe.",
};

/** On Android, the keyboard makes the page smaller instead of covering the search at the bottom. */
export const viewport: Viewport = { interactiveWidget: "resizes-content" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geist.variable} ${play.variable} antialiased`}>
      <body>{children}</body>
    </html>
  );
}
