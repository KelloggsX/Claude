"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath, updateTag } from "next/cache";
import { checkPassword, createSessionValue, requireAdmin, SESSION_COOKIE } from "@/lib/auth";
import { getAdminCategories, type ListingFormValues } from "@/lib/admin-data";
import { db } from "@/lib/db";
import { locales } from "@/lib/i18n";
import { slugify } from "@/lib/slug";
import type { Condition, ListingStatus, PriceType } from "@/generated/prisma/client";

export async function login(_prev: string | null, formData: FormData): Promise<string | null> {
  const password = String(formData.get("password") ?? "");
  if (!checkPassword(password)) {
    await new Promise((r) => setTimeout(r, 1000)); // spowalnia zgadywanie hasła
    return "Nieprawidłowe hasło";
  }
  const session = createSessionValue();
  (await cookies()).set(SESSION_COOKIE, session.value, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: session.expires,
  });
  redirect("/admin");
}

export async function logout() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/admin/login");
}

const CONDITIONS = ["NEW", "USED", "REFURBISHED", "FOR_PARTS"] as const;
const STATUSES = ["DRAFT", "ACTIVE", "RESERVED", "SOLD", "ARCHIVED"] as const;
const PRICE_TYPES = ["FIXED", "NEGOTIABLE", "ON_REQUEST"] as const;

function int(value: string) {
  const n = Number.parseInt(value.replace(/\s/g, ""), 10);
  return Number.isFinite(n) ? n : null;
}

function oneOf<T extends string>(value: string, allowed: readonly T[], fallback: T): T {
  return (allowed as readonly string[]).includes(value) ? (value as T) : fallback;
}

export type SaveResult = { error: string } | undefined;

export async function saveListing(values: ListingFormValues): Promise<SaveResult> {
  await requireAdmin();

  const categories = await getAdminCategories();
  const category = categories.find((c) => c.id === values.categoryId);
  if (!category) return { error: "Wybierz kategorię" };
  const brandName = values.brand.trim();
  const model = values.model.trim();
  if (!brandName && !model && !values.translations.pl.title.trim()) {
    return { error: "Podaj markę i model albo tytuł" };
  }

  const seller = await db.seller.findFirst({ orderBy: { createdAt: "asc" } });
  if (!seller) return { error: "Brak sprzedawcy w bazie (uruchom seed)" };

  const brand = brandName
    ? await db.brand.upsert({
        where: { slug: slugify(brandName) },
        update: {},
        create: { slug: slugify(brandName), name: brandName },
      })
    : null;

  const year = int(values.year);
  const status = oneOf<ListingStatus>(values.status, STATUSES, "DRAFT");
  const priceType = oneOf<PriceType>(values.priceType, PRICE_TYPES, "FIXED");
  const price = Number(values.priceAmount.replace(/\s/g, "").replace(",", "."));

  const attributes: Record<string, number | string> = {};
  for (const [key, raw] of Object.entries(values.attributes)) {
    const v = raw.trim();
    if (!v || !/^[a-zA-Z]+$/.test(key)) continue;
    const n = Number(v.replace(",", "."));
    attributes[key] = Number.isFinite(n) ? n : v;
  }

  const plDescription = values.translations.pl.description.trim();
  const translations = locales.map((locale) => {
    const t = values.translations[locale];
    const auto = [brandName, model].filter(Boolean).join(" ");
    const title =
      t.title.trim() || `${auto}${auto ? " – " : ""}${category.names[locale]}${year ? ` (${year})` : ""}`;
    return {
      locale,
      title,
      slug: slugify([brandName, model, year].filter(Boolean).join(" ")) || slugify(title) || "maszyna",
      // Pusty opis w EN/DE: pokazujemy opis polski, lepsze to niż pusta strona
      description: t.description.trim() || plDescription,
    };
  });

  const data = {
    sellerId: seller.id,
    categoryId: category.id,
    brandId: brand?.id ?? null,
    model: model || null,
    year,
    hoursUsed: int(values.hoursUsed),
    condition: oneOf<Condition>(values.condition, CONDITIONS, "USED"),
    status,
    priceType,
    priceAmount: priceType !== "ON_REQUEST" && Number.isFinite(price) && price > 0 ? price : null,
    currency: /^[A-Z]{3}$/.test(values.currency) ? values.currency : "EUR",
    vatIncluded: values.vatIncluded,
    countryCode: /^[A-Z]{2}$/.test(values.countryCode.toUpperCase()) ? values.countryCode.toUpperCase() : "PL",
    city: values.city.trim() || null,
    featured: values.featured,
    attributes,
  };
  const images = values.images
    .filter((src) => /^\/media\/[a-z0-9]+\.(jpg|jpeg|png|webp)$/.test(src) || /^https:\/\//.test(src))
    .map((storageKey, sortOrder) => ({ storageKey, sortOrder }));

  const existing = values.id ? await db.listing.findUnique({ where: { id: values.id } }) : null;
  const publishedAt =
    existing?.publishedAt ?? (status === "ACTIVE" || status === "RESERVED" ? new Date() : null);
  const soldAt = status === "SOLD" ? existing?.soldAt ?? new Date() : null;

  if (existing) {
    await db.$transaction([
      db.listing.update({ where: { id: existing.id }, data: { ...data, publishedAt, soldAt } }),
      db.listingTranslation.deleteMany({ where: { listingId: existing.id } }),
      db.listingTranslation.createMany({ data: translations.map((t) => ({ ...t, listingId: existing.id })) }),
      db.listingImage.deleteMany({ where: { listingId: existing.id } }),
      db.listingImage.createMany({ data: images.map((i) => ({ ...i, listingId: existing.id })) }),
    ]);
  } else {
    await db.listing.create({
      data: {
        ...data,
        publishedAt,
        soldAt,
        translations: { create: translations },
        images: { create: images },
      },
    });
  }

  refreshCatalog();
  redirect("/admin?saved=1");
}

/** Odświeża wszystkie publiczne strony po zmianie ogłoszenia. */
function refreshCatalog() {
  updateTag("catalog");
  revalidatePath("/", "layout");
}

export async function saveCompany(formData: FormData) {
  await requireAdmin();
  const seller = await db.seller.findFirst({ orderBy: { createdAt: "asc" } });
  if (!seller) return;
  const text = (key: string) => String(formData.get(key) ?? "").trim() || null;
  await db.seller.update({
    where: { id: seller.id },
    data: {
      name: text("name") ?? seller.name,
      phone: text("phone"),
      whatsapp: text("whatsapp"),
      email: text("email"),
      city: text("city"),
      website: text("website"),
    },
  });
  refreshCatalog();
  redirect("/admin?saved=1");
}

export async function deleteListing(id: string) {
  await requireAdmin();
  await db.listing.delete({ where: { id } });
  refreshCatalog();
  redirect("/admin");
}

/** Tłumaczenie opisu przez DeepL (działa, gdy ustawiono DEEPL_API_KEY). */
export async function translate(text: string, target: "en" | "de"): Promise<{ text?: string; error?: string }> {
  await requireAdmin();
  const key = process.env.DEEPL_API_KEY;
  if (!key) return { error: "Tłumaczenie wyłączone: brak klucza DEEPL_API_KEY" };
  if (!text.trim()) return { text: "" };
  const host = key.endsWith(":fx") ? "api-free.deepl.com" : "api.deepl.com";
  const response = await fetch(`https://${host}/v2/translate`, {
    method: "POST",
    headers: { Authorization: `DeepL-Auth-Key ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ text: [text], source_lang: "PL", target_lang: target === "en" ? "EN-GB" : "DE" }),
  });
  if (!response.ok) return { error: `DeepL: błąd ${response.status}` };
  const json = (await response.json()) as { translations: { text: string }[] };
  return { text: json.translations[0]?.text ?? "" };
}
