import Link from "next/link";
import { Suspense } from "react";
import { getCategories } from "@/lib/catalog";
import { getDictionary, getLocale } from "@/lib/dictionaries";
import { siteName } from "@/lib/site";
import { CraneMark } from "./crane-mark";
import { LanguageSwitcher, LanguageSwitcherFallback } from "./language-switcher";

export async function SiteHeader() {
  const locale = await getLocale();
  const [dict, categories] = await Promise.all([getDictionary(locale), getCategories(locale)]);
  const topLevel = categories.filter((c) => !c.parentId);

  return (
    <header className="bg-navy-900 text-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link href={`/${locale}`} className="flex items-center gap-2 font-display text-lg font-bold tracking-tight">
          <CraneMark className="h-7 w-7 text-amber" />
          <span>{siteName}</span>
        </Link>
        <Suspense fallback={<LanguageSwitcherFallback current={locale} label={dict.nav.language} />}>
          <LanguageSwitcher current={locale} label={dict.nav.language} />
        </Suspense>
      </div>
      <nav aria-label={dict.nav.categories} className="border-t border-navy-700">
        <ul className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-2 text-sm whitespace-nowrap">
          {topLevel.map((c) => (
            <li key={c.id}>
              <Link href={`/${locale}/${c.slug}`} className="block px-3 py-2.5 text-navy-100 hover:text-amber">
                {c.name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
