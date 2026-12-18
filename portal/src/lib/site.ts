import { locales, type Locale } from "./i18n";

export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

// Nazwa portalu: zmiana przez zmienną NEXT_PUBLIC_SITE_NAME (bez zmiany kodu)
export const siteName = process.env.NEXT_PUBLIC_SITE_NAME ?? "Machinora";

export function absoluteUrl(path: string) {
  return `${siteUrl}${path.startsWith("/") ? path : `/${path}`}`;
}

/** Linki hreflang dla strony, która ma osobny adres w każdym języku. */
export function languageAlternates(pathFor: (locale: Locale) => string | null) {
  const languages: Record<string, string> = {};
  for (const locale of locales) {
    const path = pathFor(locale);
    if (path) languages[locale] = absoluteUrl(path);
  }
  const fallback = pathFor("en");
  if (fallback) languages["x-default"] = absoluteUrl(fallback);
  return languages;
}

export function jsonLd(data: unknown) {
  return { __html: JSON.stringify(data).replace(/</g, "\\u003c") };
}
