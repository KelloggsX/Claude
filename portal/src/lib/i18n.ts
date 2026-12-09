export const locales = ["en", "pl", "de"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";

export const localeNames: Record<Locale, string> = {
  en: "English",
  pl: "Polski",
  de: "Deutsch",
};

// Format dla Intl (ceny, liczby, daty)
export const intlLocale: Record<Locale, string> = {
  en: "en-GB",
  pl: "pl-PL",
  de: "de-DE",
};

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}
