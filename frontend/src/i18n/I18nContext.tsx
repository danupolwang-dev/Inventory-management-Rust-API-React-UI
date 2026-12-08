import {
  createContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { messages, type TranslationKey } from "./messages";

export type Language = "en" | "th";

type Translate = (
  key: TranslationKey,
  vars?: Record<string, string | number>
) => string;

export interface I18nValue {
  language: Language;
  setLanguage: (language: Language) => void;
  t: Translate;
}

const STORAGE_KEY = "language";

export const I18nContext = createContext<I18nValue | null>(null);

function getInitialLanguage(): Language {
  const saved = localStorage.getItem(STORAGE_KEY);

  if (saved === "en" || saved === "th") return saved;

  return navigator.language?.toLowerCase().startsWith("th") ? "th" : "en";
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(getInitialLanguage);

  function setLanguage(next: Language) {
    setLanguageState(next);
    localStorage.setItem(STORAGE_KEY, next);
    document.documentElement.lang = next;
  }

  // Replaces {placeholders} such as {page} or {total}.
  const t = useMemo<Translate>(
    () => (key, vars) => {
      const template = messages[language][key] ?? messages.en[key] ?? key;

      if (!vars) return template;

      return template.replace(/\{(\w+)\}/g, (match, name: string) =>
        name in vars ? String(vars[name]) : match
      );
    },
    [language]
  );

  return (
    <I18nContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </I18nContext.Provider>
  );
}
