/*
 * Dane startowe: drzewo kategorii w 3 językach, sprzedawca GEP Poland
 * i kilka PRZYKŁADOWYCH ogłoszeń do testów wyglądu (nie są to prawdziwe oferty).
 * Uruchomienie: npm run db:seed
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

type Names = { en: string; pl: string; de: string };
type CategorySeed = { key: string; names: Names; children?: CategorySeed[] };

const categories: CategorySeed[] = [
  {
    key: "cranes",
    names: { en: "Cranes", pl: "Żurawie", de: "Krane" },
    children: [
      { key: "tower-cranes", names: { en: "Tower cranes", pl: "Żurawie wieżowe", de: "Turmdrehkrane" } },
      { key: "self-erecting-cranes", names: { en: "Self-erecting cranes", pl: "Żurawie szybkomontażowe", de: "Schnelleinsatzkrane" } },
      { key: "mobile-cranes", names: { en: "Mobile cranes", pl: "Żurawie samojezdne", de: "Mobilkrane" } },
      { key: "crawler-cranes", names: { en: "Crawler cranes", pl: "Żurawie gąsienicowe", de: "Raupenkrane" } },
      { key: "loader-cranes", names: { en: "Loader cranes", pl: "Żurawie przeładunkowe HDS", de: "Ladekrane" } },
      { key: "mini-cranes", names: { en: "Mini cranes and pick and carry", pl: "Minidźwigi i pick and carry", de: "Minikrane und Pick-and-Carry" } },
    ],
  },
  {
    key: "recycling-machines",
    names: { en: "Recycling machines", pl: "Maszyny do recyklingu", de: "Recyclingmaschinen" },
    children: [
      { key: "shredders", names: { en: "Shredders", pl: "Rozdrabniacze", de: "Zerkleinerer" } },
      { key: "screeners", names: { en: "Screeners", pl: "Przesiewacze", de: "Siebanlagen" } },
      { key: "crushers-separators", names: { en: "Crushers and separators", pl: "Kruszarki i separatory", de: "Brecher und Separatoren" } },
    ],
  },
  { key: "wood-chippers", names: { en: "Wood chippers", pl: "Rębaki do drewna", de: "Holzhacker" } },
  { key: "metalworking", names: { en: "Metalworking machines", pl: "Maszyny do obróbki metalu", de: "Metallbearbeitungsmaschinen" } },
  { key: "construction", names: { en: "Construction machinery", pl: "Maszyny budowlane", de: "Baumaschinen" } },
  { key: "parts", names: { en: "Parts and attachments", pl: "Części i osprzęt", de: "Ersatzteile und Anbaugeräte" } },
];

const locales = ["en", "pl", "de"] as const;

function slugify(text: string) {
  return text
    .toLowerCase()
    .replace(/ł/g, "l")
    .replace(/ß/g, "ss")
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

async function upsertCategory(seed: CategorySeed, sortOrder: number, parentId: string | null) {
  const category = await db.category.upsert({
    where: { key: seed.key },
    update: { sortOrder, parentId },
    create: { key: seed.key, sortOrder, parentId },
  });
  for (const locale of locales) {
    const name = seed.names[locale];
    await db.categoryTranslation.upsert({
      where: { categoryId_locale: { categoryId: category.id, locale } },
      update: { name, slug: slugify(name) },
      create: { categoryId: category.id, locale, name, slug: slugify(name) },
    });
  }
  for (const [i, child] of (seed.children ?? []).entries()) {
    await upsertCategory(child, i, category.id);
  }
}

type ListingSeed = {
  category: string;
  brand: string;
  model: string;
  year: number;
  hoursUsed?: number;
  priceAmount?: number;
  priceType?: "FIXED" | "NEGOTIABLE" | "ON_REQUEST";
  status?: "ACTIVE" | "RESERVED";
  city: string;
  attributes: Record<string, string | number>;
  description: Names;
  kind: Names;
};

const sampleListings: ListingSeed[] = [
  {
    category: "tower-cranes",
    brand: "Liebherr",
    model: "71 EC-B 5",
    year: 2008,
    priceAmount: 89000,
    priceType: "NEGOTIABLE",
    city: "Gliwice",
    attributes: { maxLoadKg: 5000, tipLoadKg: 1300, jibLengthM: 50, hookHeightM: 38.3 },
    kind: { en: "tower crane", pl: "żuraw wieżowy", de: "Turmdrehkran" },
    description: {
      en: "SAMPLE LISTING for layout testing. Flat-top tower crane with full documentation, regularly serviced, ready for UDT/TÜV inspection.",
      pl: "PRZYKŁADOWE OGŁOSZENIE do testów wyglądu. Żuraw wieżowy typu flat-top z pełną dokumentacją, regularnie serwisowany, gotowy do odbioru UDT.",
      de: "BEISPIELINSERAT zum Testen des Layouts. Obendreher ohne Turmspitze mit vollständiger Dokumentation, regelmäßig gewartet, bereit für die Abnahme.",
    },
  },
  {
    category: "self-erecting-cranes",
    brand: "Potain",
    model: "Igo 32",
    year: 2015,
    priceAmount: 64000,
    city: "Katowice",
    status: "RESERVED",
    attributes: { maxLoadKg: 4000, tipLoadKg: 1000, jibLengthM: 26, hookHeightM: 22.6 },
    kind: { en: "self-erecting crane", pl: "żuraw szybkomontażowy", de: "Schnelleinsatzkran" },
    description: {
      en: "SAMPLE LISTING for layout testing. Compact self-erecting crane with remote control, transport axle included.",
      pl: "PRZYKŁADOWE OGŁOSZENIE do testów wyglądu. Kompaktowy żuraw szybkomontażowy ze sterowaniem radiowym, z osią transportową.",
      de: "BEISPIELINSERAT zum Testen des Layouts. Kompakter Schnelleinsatzkran mit Funkfernsteuerung, inklusive Transportachse.",
    },
  },
  {
    category: "shredders",
    brand: "Doppstadt",
    model: "DW 3080",
    year: 2019,
    hoursUsed: 4200,
    priceAmount: 245000,
    city: "Wrocław",
    attributes: { powerKw: 450, weightKg: 32000, throughputTph: 80 },
    kind: { en: "slow-speed shredder", pl: "rozdrabniacz wolnoobrotowy", de: "Langsamläufer-Zerkleinerer" },
    description: {
      en: "SAMPLE LISTING for layout testing. Slow-speed shredder for waste wood, green waste and commercial waste.",
      pl: "PRZYKŁADOWE OGŁOSZENIE do testów wyglądu. Rozdrabniacz wolnoobrotowy do drewna odpadowego, odpadów zielonych i komunalnych.",
      de: "BEISPIELINSERAT zum Testen des Layouts. Langsamläufer für Altholz, Grünschnitt und Gewerbeabfall.",
    },
  },
  {
    category: "wood-chippers",
    brand: "Jenz",
    model: "HEM 583",
    year: 2017,
    hoursUsed: 6100,
    priceType: "ON_REQUEST",
    city: "Poznań",
    attributes: { powerKw: 390, maxDiameterCm: 58 },
    kind: { en: "drum chipper", pl: "rębak bębnowy", de: "Trommelhacker" },
    description: {
      en: "SAMPLE LISTING for layout testing. Drum chipper for energy wood chips, crane feeding, new knives fitted.",
      pl: "PRZYKŁADOWE OGŁOSZENIE do testów wyglądu. Rębak bębnowy do zrębki energetycznej, z żurawiem załadowczym, nowe noże.",
      de: "BEISPIELINSERAT zum Testen des Layouts. Trommelhacker für Energiehackschnitzel, Kranbeschickung, neue Messer.",
    },
  },
  {
    category: "mobile-cranes",
    brand: "Liebherr",
    model: "LTM 1050-3.1",
    year: 2012,
    hoursUsed: 11800,
    priceAmount: 310000,
    city: "Łódź",
    attributes: { maxLoadKg: 50000, jibLengthM: 38, powerKw: 300, weightKg: 36000 },
    kind: { en: "all-terrain crane", pl: "żuraw samojezdny", de: "Mobilkran" },
    description: {
      en: "SAMPLE LISTING for layout testing. Three-axle all-terrain crane, 50 t capacity, valid inspections.",
      pl: "PRZYKŁADOWE OGŁOSZENIE do testów wyglądu. Trzyosiowy żuraw samojezdny o udźwigu 50 t, aktualne badania.",
      de: "BEISPIELINSERAT zum Testen des Layouts. Dreiachsiger Mobilkran, 50 t Tragfähigkeit, gültige Prüfungen.",
    },
  },
];

async function main() {
  for (const [i, seed] of categories.entries()) await upsertCategory(seed, i, null);

  const seller = await db.seller.upsert({
    where: { slug: "gep-poland" },
    update: {},
    create: {
      slug: "gep-poland",
      name: "GEP Poland",
      countryCode: "PL",
      // Dane kontaktowe do uzupełnienia przez właściciela
      email: "sales@example.com",
      status: "VERIFIED",
    },
  });

  // Przykładowe ogłoszenia tylko na życzenie (SEED_SAMPLE_LISTINGS=1) i tylko w pustej bazie.
  // Na serwerze produkcyjnym ich nie tworzymy.
  if (process.env.SEED_SAMPLE_LISTINGS !== "1") return;
  if ((await db.listing.count()) > 0) return;

  for (const [i, item] of sampleListings.entries()) {
    const category = await db.category.findUniqueOrThrow({ where: { key: item.category } });
    const brand = await db.brand.upsert({
      where: { slug: slugify(item.brand) },
      update: {},
      create: { slug: slugify(item.brand), name: item.brand },
    });
    await db.listing.create({
      data: {
        sellerId: seller.id,
        categoryId: category.id,
        brandId: brand.id,
        model: item.model,
        year: item.year,
        hoursUsed: item.hoursUsed,
        status: item.status ?? "ACTIVE",
        priceType: item.priceType ?? "FIXED",
        priceAmount: item.priceAmount,
        currency: "EUR",
        countryCode: "PL",
        city: item.city,
        attributes: item.attributes,
        featured: i === 0,
        publishedAt: new Date(Date.UTC(2026, 11, 1 + i)),
        translations: {
          create: locales.map((locale) => {
            const title = `${item.brand} ${item.model} ${item.kind[locale]} (${item.year})`;
            return {
              locale,
              title,
              slug: slugify(`${item.brand} ${item.model} ${item.year}`),
              description: item.description[locale],
            };
          }),
        },
      },
    });
  }
}

main()
  .then(() => console.log("Seed: OK"))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
