"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { localeNames, locales, type Locale } from "@/lib/i18n";

/**
 * Podmienia prefiks języka w bieżącym adresie. Strony kategorii i ogłoszeń
 * same przekierowują na przetłumaczony slug, więc wystarczy zmienić prefiks.
 */
type Props = { current: Locale; label: string };

export function LanguageSwitcher(props: Props) {
  const pathname = usePathname();
  return <LanguageLinks {...props} rest={pathname.replace(/^\/(en|pl|de)(?=\/|$)/, "")} />;
}

/** Wersja statyczna (przed hydracją): linki do stron głównych języków. */
export function LanguageSwitcherFallback(props: Props) {
  return <LanguageLinks {...props} rest="" />;
}

function LanguageLinks({ current, label, rest }: Props & { rest: string }) {
  return (
    <nav aria-label={label} className="flex items-center gap-1 text-sm">
      {locales.map((locale) => (
        <Link
          key={locale}
          href={`/${locale}${rest}`}
          hrefLang={locale}
          lang={locale}
          title={localeNames[locale]}
          aria-current={locale === current ? "true" : undefined}
          className={
            locale === current
              ? "rounded-sm bg-amber px-2 py-1 font-semibold uppercase text-navy-950"
              : "rounded-sm px-2 py-1 uppercase text-navy-100 hover:bg-navy-700"
          }
        >
          {locale}
        </Link>
      ))}
    </nav>
  );
}
