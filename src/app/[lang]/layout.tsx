import type { Metadata, Viewport } from "next";
import { Geist, Play } from "next/font/google";
import { notFound } from "next/navigation";
import { LanguageProvider } from "@/components/LanguageProvider";
import { isLanguage, LANGUAGES } from "@/lib/language";
import { TEXTS } from "@/lib/texts";
import "../globals.css";

const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });
const play = Play({ variable: "--font-play", weight: "700", subsets: ["latin"] });

export const generateStaticParams = () => LANGUAGES.map((lang) => ({ lang }));

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLanguage(lang)) notFound();
  return { title: "Weather Globe", description: TEXTS[lang].description };
}

/** On Android, the keyboard makes the page smaller instead of covering the search at the bottom. */
export const viewport: Viewport = { interactiveWidget: "resizes-content" };

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLanguage(lang)) notFound();
  return (
    <html lang={lang} className={`${geist.variable} ${play.variable} antialiased`}>
      <body>
        <LanguageProvider language={lang}>{children}</LanguageProvider>
      </body>
    </html>
  );
}
