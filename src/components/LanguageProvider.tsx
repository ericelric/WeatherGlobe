"use client";

import { createContext, type ReactNode, useContext } from "react";
import type { Language } from "@/lib/language";
import { TEXTS } from "@/lib/texts";

const LanguageContext = createContext<Language>("en");

export function LanguageProvider({ language, children }: { language: Language; children: ReactNode }) {
  return <LanguageContext value={language}>{children}</LanguageContext>;
}

export function useLanguage() {
  const language = useContext(LanguageContext);
  return { language, texts: TEXTS[language] };
}
