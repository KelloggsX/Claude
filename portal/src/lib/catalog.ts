import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "./db";
import { locales, type Locale } from "./i18n";

/*
 * Warstwa odczytu katalogu. Wszystkie funkcje zwracają zwykłe obiekty
 * (bez typów Prisma), żeby dało się je cache'ować dyrektywą "use cache".
 * Po zmianie ogłoszenia w panelu wystarczy revalidateTag("catalog").
 */

export type CategorySummary = {
  id: string;
  key: string;
  parentId: string | null;
  name: string;
  slug: string;
  description: string | null;
  slugs: Partial<Record<Locale, string>>;
  activeCount: number;
};

export type ListingCard = {
  id: string;
  number: number;
  title: string;
  slug: string;
  brand: string | null;
  model: string | null;
  year: number | null;
  hoursUsed: number | null;
  condition: string;
  status: string;
  priceType: string;
  priceAmount: number | null;
  currency: string;
  vatIncluded: boolean;
  countryCode: string;
  city: string | null;
  categorySlug: string;
  image: { src: string; alt: string | null } | null;
};

export type ListingDetail = ListingCard & {
  description: string;
  attributes: Record<string, string | number>;
  images: { src: string; alt: string | null }[];
  category: { key: string; name: string; slug: string; parent: { name: string; slug: string } | null };
  seller: { name: string; phone: string | null; whatsapp: string | null; email: string | null; countryCode: string; city: string | null };
  /** Ścieżka ogłoszenia w każdym języku, w którym istnieje tłumaczenie */
  paths: Partial<Record<Locale, string>>;
  updatedAt: string;
};

const PUBLIC_STATUSES = ["ACTIVE", "RESERVED", "SOLD"] as const;

function imageSrc(storageKey: string) {
  if (/^https?:\/\//.test(storageKey) || storageKey.startsWith("/")) return storageKey;
  const base = process.env.NEXT_PUBLIC_IMAGES_URL ?? "";
  return `${base}/${storageKey}`;
}

export function listingPath(locale: Locale, categorySlug: string, slug: string, number: number) {
  return `/${locale}/${categorySlug}/${slug}-${number}`;
}

/** Wyciąga numer ogłoszenia z końca sluga, np. "liebherr-71-ec-b-2008-1004" → 1004 */
export function parseListingNumber(param: string): number | null {
  const match = /-(\d+)$/.exec(param) ?? /^(\d+)$/.exec(param);
  return match ? Number(match[1]) : null;
}

export async function getCategories(locale: Locale): Promise<CategorySummary[]> {
  "use cache";
  cacheTag("catalog");
  cacheLife("hours");

  const rows = await db.category.findMany({
    orderBy: { sortOrder: "asc" },
    include: {
      translations: true,
      _count: { select: { listings: { where: { status: "ACTIVE" } } } },
    },
  });

  const summaries = rows.map((row) => {
    const own = row.translations.find((t) => t.locale === locale) ?? row.translations[0];
    const slugs: Partial<Record<Locale, string>> = {};
    for (const t of row.translations) slugs[t.locale] = t.slug;
    return {
      id: row.id,
      key: row.key,
      parentId: row.parentId,
      name: own?.name ?? row.key,
      slug: own?.slug ?? row.key,
      description: own?.description ?? null,
      slugs,
      activeCount: row._count.listings,
    };
  });

  // Licznik kategorii nadrzędnej obejmuje ogłoszenia z podkategorii
  for (const parent of summaries.filter((c) => !c.parentId)) {
    parent.activeCount += summaries
      .filter((c) => c.parentId === parent.id)
      .reduce((sum, c) => sum + c.activeCount, 0);
  }
  return summaries;
}

/** Szuka kategorii po slugu w dowolnym języku (pozwala przekierować na właściwy adres). */
export async function findCategoryBySlug(locale: Locale, slug: string) {
  const categories = await getCategories(locale);
  return (
    categories.find((c) => c.slug === slug) ??
    categories.find((c) => locales.some((l) => c.slugs[l] === slug)) ??
    null
  );
}

type ListingWithRelations = Awaited<ReturnType<typeof queryListings>>[number];

function queryListings(where: Prisma.ListingWhereInput, take?: number) {
  return db.listing.findMany({
    where,
    take,
    orderBy: [{ featured: "desc" }, { publishedAt: "desc" }],
    include: {
      brand: true,
      translations: true,
      images: { orderBy: { sortOrder: "asc" } },
      category: { include: { translations: true, parent: { include: { translations: true } } } },
      seller: true,
    },
  });
}

function toCard(row: ListingWithRelations, locale: Locale): ListingCard {
  const t = row.translations.find((x) => x.locale === locale) ?? row.translations[0];
  const cat = row.category.translations.find((x) => x.locale === locale) ?? row.category.translations[0];
  const first = row.images[0];
  return {
    id: row.id,
    number: row.number,
    title: t?.title ?? `${row.brand?.name ?? ""} ${row.model ?? ""}`.trim(),
    slug: t?.slug ?? String(row.number),
    brand: row.brand?.name ?? null,
    model: row.model,
    year: row.year,
    hoursUsed: row.hoursUsed,
    condition: row.condition,
    status: row.status,
    priceType: row.priceType,
    priceAmount: row.priceAmount ? Number(row.priceAmount) : null,
    currency: row.currency,
    vatIncluded: row.vatIncluded,
    countryCode: row.countryCode,
    city: row.city,
    categorySlug: cat?.slug ?? row.category.key,
    image: first ? { src: imageSrc(first.storageKey), alt: first.alt } : null,
  };
}

export async function getFeaturedListings(locale: Locale, take = 6): Promise<ListingCard[]> {
  "use cache";
  cacheTag("catalog");
  cacheLife("hours");
  const rows = await queryListings({ status: "ACTIVE" }, take);
  return rows.map((r) => toCard(r, locale));
}

export async function getListingsInCategory(locale: Locale, categoryId: string): Promise<ListingCard[]> {
  "use cache";
  cacheTag("catalog");
  cacheLife("hours");
  const rows = await queryListings({
    status: { in: ["ACTIVE", "RESERVED"] },
    OR: [{ categoryId }, { category: { parentId: categoryId } }],
  });
  return rows.map((r) => toCard(r, locale));
}

export async function getListing(locale: Locale, number: number): Promise<ListingDetail | null> {
  "use cache";
  cacheTag("catalog", `listing-${number}`);
  cacheLife("hours");

  const [row] = await queryListings({ number, status: { in: [...PUBLIC_STATUSES] } }, 1);
  if (!row) return null;

  const card = toCard(row, locale);
  const t = row.translations.find((x) => x.locale === locale) ?? row.translations[0];
  const cat = row.category.translations.find((x) => x.locale === locale) ?? row.category.translations[0];
  const parentT = row.category.parent
    ? row.category.parent.translations.find((x) => x.locale === locale) ?? row.category.parent.translations[0]
    : null;

  const paths: Partial<Record<Locale, string>> = {};
  for (const tr of row.translations) {
    const catSlug = row.category.translations.find((x) => x.locale === tr.locale)?.slug;
    if (catSlug) paths[tr.locale] = listingPath(tr.locale, catSlug, tr.slug, row.number);
  }

  return {
    ...card,
    description: t?.description ?? "",
    attributes: (row.attributes ?? {}) as Record<string, string | number>,
    images: row.images.map((img) => ({ src: imageSrc(img.storageKey), alt: img.alt })),
    category: {
      key: row.category.key,
      name: cat?.name ?? row.category.key,
      slug: cat?.slug ?? row.category.key,
      parent: parentT ? { name: parentT.name, slug: parentT.slug } : null,
    },
    seller: {
      name: row.seller.name,
      phone: row.seller.phone,
      whatsapp: row.seller.whatsapp,
      email: row.seller.email,
      countryCode: row.seller.countryCode,
      city: row.seller.city,
    },
    paths,
    updatedAt: row.updatedAt.toISOString(),
  };
}

/** Wszystkie publiczne adresy do sitemap.xml */
export async function getSitemapEntries() {
  "use cache";
  cacheTag("catalog");
  cacheLife("hours");

  const [categories, listings] = await Promise.all([
    db.category.findMany({ include: { translations: true } }),
    db.listing.findMany({
      where: { status: { in: [...PUBLIC_STATUSES] } },
      include: { translations: true, category: { include: { translations: true } } },
    }),
  ]);

  return {
    categories: categories.map((c) => ({
      slugs: Object.fromEntries(c.translations.map((t) => [t.locale, t.slug])) as Partial<Record<Locale, string>>,
    })),
    listings: listings.map((l) => ({
      updatedAt: l.updatedAt.toISOString(),
      paths: Object.fromEntries(
        l.translations.flatMap((t) => {
          const catSlug = l.category.translations.find((x) => x.locale === t.locale)?.slug;
          return catSlug ? [[t.locale, listingPath(t.locale, catSlug, t.slug, l.number)]] : [];
        }),
      ) as Partial<Record<Locale, string>>,
    })),
  };
}
