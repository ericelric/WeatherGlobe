import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLanguage } from "@/lib/language";
import { EnglishPrivacy } from "./EnglishPrivacy";
import { GermanPrivacy } from "./GermanPrivacy";
import { LINK } from "./parts";

const PAGES = {
  en: {
    title: "Privacy",
    description: "What Weather Globe stores and which services your browser contacts.",
    back: "Back to the globe",
    updated: "Last updated: 27 December 2026",
    Content: EnglishPrivacy,
  },
  de: {
    title: "Datenschutz",
    description: "Was Weather Globe speichert und welche Dienste dein Browser aufruft.",
    back: "Zurück zum Globus",
    updated: "Zuletzt aktualisiert: 27. Dezember 2026",
    Content: GermanPrivacy,
  },
};

export async function generateMetadata({ params }: PageProps<"/[lang]/privacy">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLanguage(lang)) notFound();
  const { title, description } = PAGES[lang];
  return { title: `${title} – Weather Globe`, description };
}

export default async function PrivacyPage({ params }: PageProps<"/[lang]/privacy">) {
  const { lang } = await params;
  if (!isLanguage(lang)) notFound();
  const { title, back, updated, Content } = PAGES[lang];
  return (
    <main data-globe="minimal" className="min-h-dvh bg-(--ground) px-4 py-10 text-(--ink) sm:px-6 sm:py-16">
      <article className="mx-auto max-w-2xl leading-relaxed">
        <Link href={`/${lang}`} className={`text-sm ${LINK}`}>
          {back}
        </Link>
        <h1 className="mt-6 font-title text-3xl font-bold">{title}</h1>
        <Content />
        <p className="mt-10 text-sm text-(--muted)">{updated}</p>
      </article>
    </main>
  );
}
