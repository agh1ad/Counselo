// @refresh reset
import { useEffect, useMemo } from "react";
import type { ReactNode } from "react";
import { getAlternateLanguagePath } from "@workspace/api-zod/browser";
import { useLocation } from "wouter";
import { en } from "@/translations/en";
import { ar } from "@/translations/ar";
import { enSyr } from "@/translations/en-syr";
import { arSyr } from "@/translations/ar-syr";
import { enUae } from "@/translations/en-uae";
import { arUae } from "@/translations/ar-uae";
import { useRegion } from "@/contexts/RegionContext";
import { LanguageContext } from "@/contexts/LanguageContextCore";
import { preparePublicTranslations } from "@/lib/public-translations";

export type { Lang, Translations, LanguageContextType } from "@/contexts/LanguageContextCore";
export { useLanguage } from "@/contexts/LanguageContextCore";

export function LanguageProvider({ children }: { children: ReactNode }) {
  const { region, lang } = useRegion();
  const [location, navigate] = useLocation();
  const toggleLang = () => {
    const suffix = typeof window === "undefined" ? "" : window.location.search + window.location.hash;
    navigate(getAlternateLanguagePath(location + suffix));
  };
  const isRTL = lang === "ar";
  const t = useMemo(() => {
    const source = region === "syr" ? (lang === "en" ? enSyr : arSyr) : region === "uae" ? (lang === "en" ? enUae : arUae) : (lang === "en" ? en : ar);
    return preparePublicTranslations(source, region, lang);
  }, [region, lang]);
  useEffect(() => {
    document.documentElement.dir = isRTL ? "rtl" : "ltr";
    document.documentElement.lang = lang;
  }, [lang, isRTL]);
  return <LanguageContext.Provider value={{ lang, t, toggleLang, isRTL }}>{children}</LanguageContext.Provider>;
}
