import { useSettings } from "../hooks/useSettings";
import { AppLanguage, settingsStore } from "./settings";

export function isEnglish(lang?: AppLanguage): boolean {
  return (lang ?? settingsStore.getSnapshot().language) === "en";
}

export function tr(fr: string, en: string, lang?: AppLanguage): string {
  return isEnglish(lang) ? en : fr;
}

export function useLang(): AppLanguage {
  const settings = useSettings();
  return settings.language === "en" ? "en" : "fr";
}

export function useT(): (fr: string, en: string) => string {
  const lang = useLang();
  return (fr: string, en: string) => (lang === "en" ? en : fr);
}
