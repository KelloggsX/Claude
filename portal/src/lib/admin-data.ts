import "server-only";
import { db } from "./db";
import { locales, type Locale } from "./i18n";

export type AdminCategory = { id: string; label: string; names: Record<Locale, string> };

/** Kategorie do listy wyboru: "Żurawie › Żurawie wieżowe" */
export async function getAdminCategories(): Promise<AdminCategory[]> {
  const rows = await db.category.findMany({ orderBy: { sortOrder: "asc" }, include: { translations: true } });
  const name = (id: string, locale: Locale) => {
    const row = rows.find((r) => r.id === id)!;
    return row.translations.find((t) => t.locale === locale)?.name ?? row.key;
  };
  const result: AdminCategory[] = [];
  for (const parent of rows.filter((r) => !r.parentId)) {
    const children = rows.filter((r) => r.parentId === parent.id);
    for (const row of [parent, ...children]) {
      result.push({
        id: row.id,
        label: row.parentId ? `${name(parent.id, "pl")} › ${name(row.id, "pl")}` : name(row.id, "pl"),
        names: Object.fromEntries(locales.map((l) => [l, name(row.id, l)])) as Record<Locale, string>,
      });
    }
  }
  return result;
}

export async function getAdminListings() {
  const rows = await db.listing.findMany({
    orderBy: { updatedAt: "desc" },
    include: { translations: true, images: { orderBy: { sortOrder: "asc" }, take: 1 }, brand: true },
  });
  return rows.map((r) => {
    const t = r.translations.find((x) => x.locale === "pl") ?? r.translations[0];
    return {
      id: r.id,
      number: r.number,
      title: t?.title ?? `${r.brand?.name ?? ""} ${r.model ?? ""}`,
      status: r.status,
      priceAmount: r.priceAmount ? Number(r.priceAmount) : null,
      currency: r.currency,
      image: r.images[0]?.storageKey ?? null,
    };
  });
}

export type ListingFormValues = {
  id?: string;
  number?: number;
  categoryId: string;
  brand: string;
  model: string;
  year: string;
  hoursUsed: string;
  condition: string;
  status: string;
  priceType: string;
  priceAmount: string;
  currency: string;
  vatIncluded: boolean;
  countryCode: string;
  city: string;
  featured: boolean;
  attributes: Record<string, string>;
  translations: Record<Locale, { title: string; description: string }>;
  images: string[];
};

export async function getListingForm(id: string): Promise<ListingFormValues | null> {
  const r = await db.listing.findUnique({
    where: { id },
    include: { translations: true, images: { orderBy: { sortOrder: "asc" } }, brand: true },
  });
  if (!r) return null;
  const tr = (l: Locale) => r.translations.find((t) => t.locale === l);
  return {
    id: r.id,
    number: r.number,
    categoryId: r.categoryId,
    brand: r.brand?.name ?? "",
    model: r.model ?? "",
    year: r.year?.toString() ?? "",
    hoursUsed: r.hoursUsed?.toString() ?? "",
    condition: r.condition,
    status: r.status,
    priceType: r.priceType,
    priceAmount: r.priceAmount ? Number(r.priceAmount).toString() : "",
    currency: r.currency,
    vatIncluded: r.vatIncluded,
    countryCode: r.countryCode,
    city: r.city ?? "",
    featured: r.featured,
    attributes: Object.fromEntries(
      Object.entries((r.attributes ?? {}) as Record<string, unknown>).map(([k, v]) => [k, String(v)]),
    ),
    translations: Object.fromEntries(
      locales.map((l) => [
        l,
        { title: tr(l)?.title ?? "", description: tr(l)?.description ?? "" },
      ]),
    ) as ListingFormValues["translations"],
    images: r.images.map((i) => i.storageKey),
  };
}
