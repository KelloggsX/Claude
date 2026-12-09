import type { MetadataRoute } from "next";
import { getSitemapEntries } from "@/lib/catalog";
import { locales, type Locale } from "@/lib/i18n";
import { absoluteUrl } from "@/lib/site";

function alternates(paths: Partial<Record<Locale, string>>) {
  return {
    languages: Object.fromEntries(
      Object.entries(paths).map(([locale, path]) => [locale, absoluteUrl(path!)]),
    ),
  };
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { categories, listings } = await getSitemapEntries();
  const entries: MetadataRoute.Sitemap = [];

  const home = Object.fromEntries(locales.map((l) => [l, `/${l}`])) as Record<Locale, string>;
  for (const locale of locales) {
    entries.push({ url: absoluteUrl(home[locale]), alternates: alternates(home), priority: 1 });
  }

  for (const category of categories) {
    const paths = Object.fromEntries(
      Object.entries(category.slugs).map(([l, slug]) => [l, `/${l}/${slug}`]),
    ) as Partial<Record<Locale, string>>;
    for (const path of Object.values(paths)) {
      entries.push({ url: absoluteUrl(path!), alternates: alternates(paths), priority: 0.8 });
    }
  }

  for (const listing of listings) {
    for (const path of Object.values(listing.paths)) {
      entries.push({
        url: absoluteUrl(path!),
        lastModified: listing.updatedAt,
        alternates: alternates(listing.paths),
        priority: 0.6,
      });
    }
  }
  return entries;
}
