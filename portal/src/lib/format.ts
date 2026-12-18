import { intlLocale, type Locale } from "./i18n";

export function formatPrice(locale: Locale, amount: number, currency: string) {
  return new Intl.NumberFormat(intlLocale[locale], {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatNumber(locale: Locale, value: number) {
  return new Intl.NumberFormat(intlLocale[locale]).format(value);
}

export function countryName(locale: Locale, code: string) {
  try {
    return new Intl.DisplayNames([intlLocale[locale]], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}

/** Jednostki parametrów technicznych (klucz parametru → jednostka) */
export const attributeUnits: Record<string, string> = {
  maxLoadKg: "kg",
  tipLoadKg: "kg",
  jibLengthM: "m",
  hookHeightM: "m",
  powerKw: "kW",
  weightKg: "kg",
  throughputTph: "t/h",
  maxDiameterCm: "cm",
};

/** Odmiana rzeczownika przez liczbę (np. 1 maszyna, 2 maszyny, 5 maszyn) */
export function plural(locale: Locale, count: number, forms: Partial<Record<Intl.LDMLPluralRule, string>>) {
  const rule = new Intl.PluralRules(intlLocale[locale]).select(count);
  return `${count} ${forms[rule] ?? forms.other ?? ""}`;
}
