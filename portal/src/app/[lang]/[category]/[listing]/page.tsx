import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { CraneMark } from "@/components/crane-mark";
import { Price } from "@/components/price";
import { getListing, getSitemapEntries, parseListingNumber } from "@/lib/catalog";
import { getDictionary, getLocale } from "@/lib/dictionaries";
import { attributeUnits, countryName, formatNumber } from "@/lib/format";
import { absoluteUrl, jsonLd, languageAlternates } from "@/lib/site";

// Znane adresy są prerenderowane w buildzie (pełny HTML, poprawne kody odpowiedzi).
// Nowe adresy renderują się na żądanie; brak strony = 404 z noindex w treści.
export const instant = false;

export async function generateStaticParams({ params }: { params: { category: string } }) {
  const locale = await getLocale();
  const { listings } = await getSitemapEntries();
  const result = listings
    .map((l) => l.paths[locale])
    .filter((p): p is string => !!p && p.split("/")[2] === params.category)
    .map((p) => ({ listing: p.split("/")[3] }));
  // Cache Components wymaga co najmniej jednego parametru; placeholder kończy się 404
  return result.length > 0 ? result : [{ listing: "__placeholder__" }];
}

async function load(param: string) {
  const locale = await getLocale();
  const number = parseListingNumber(param);
  const listing = number ? await getListing(locale, number) : null;
  if (!listing) notFound();
  return { locale, listing };
}

export async function generateMetadata({ params }: PageProps<"/[lang]/[category]/[listing]">): Promise<Metadata> {
  const { listing: param } = await params;
  const { locale, listing } = await load(param);
  const image = listing.images[0];
  return {
    title: listing.title,
    description: listing.description.slice(0, 160),
    alternates: {
      canonical: listing.paths[locale],
      languages: languageAlternates((l) => listing.paths[l] ?? null),
    },
    openGraph: { type: "website", title: listing.title, images: image ? [{ url: image.src }] : undefined },
  };
}

export default async function ListingPage({ params }: PageProps<"/[lang]/[category]/[listing]">) {
  const { category, listing: param } = await params;
  const { locale, listing } = await load(param);
  const canonical = listing.paths[locale];
  if (canonical && canonical !== `/${locale}/${decodeURIComponent(category)}/${decodeURIComponent(param)}`) {
    permanentRedirect(canonical);
  }
  const dict = await getDictionary(locale);
  const l = dict.listing;

  const facts: [string, string][] = [
    [l.brand, listing.brand ?? "—"],
    [l.model, listing.model ?? "—"],
    [l.year, listing.year ? String(listing.year) : "—"],
    ...(listing.hoursUsed != null ? [[l.hours, `${formatNumber(locale, listing.hoursUsed)} h`] as [string, string]] : []),
    [l.condition, l.conditions[listing.condition as keyof typeof l.conditions] ?? listing.condition],
    [l.location, [listing.city, countryName(locale, listing.countryCode)].filter(Boolean).join(", ")],
  ];
  const specs = Object.entries(listing.attributes).map(([key, value]) => {
    const label = l.attributes[key as keyof typeof l.attributes] ?? key;
    const unit = attributeUnits[key];
    const shown = typeof value === "number" ? formatNumber(locale, value) : value;
    return [label, unit ? `${shown} ${unit}` : String(shown)] as const;
  });

  const productLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: listing.title,
    description: listing.description,
    sku: String(listing.number),
    brand: listing.brand ? { "@type": "Brand", name: listing.brand } : undefined,
    model: listing.model ?? undefined,
    productionDate: listing.year ? String(listing.year) : undefined,
    image: listing.images.map((i) => (i.src.startsWith("http") ? i.src : absoluteUrl(i.src))),
    offers: {
      "@type": "Offer",
      url: canonical ? absoluteUrl(canonical) : undefined,
      priceCurrency: listing.currency,
      price: listing.priceType !== "ON_REQUEST" ? listing.priceAmount ?? undefined : undefined,
      itemCondition:
        listing.condition === "NEW" ? "https://schema.org/NewCondition"
        : listing.condition === "REFURBISHED" ? "https://schema.org/RefurbishedCondition"
        : "https://schema.org/UsedCondition",
      availability: listing.status === "SOLD" ? "https://schema.org/SoldOut" : "https://schema.org/InStock",
      seller: { "@type": "Organization", name: listing.seller.name },
    },
  };
  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      ...(listing.category.parent ? [{ name: listing.category.parent.name, path: `/${locale}/${listing.category.parent.slug}` }] : []),
      { name: listing.category.name, path: `/${locale}/${listing.category.slug}` },
      { name: listing.title, path: canonical ?? "" },
    ].map((b, i) => ({ "@type": "ListItem", position: i + 1, name: b.name, item: absoluteUrl(b.path) })),
  };

  const [cover, ...gallery] = listing.images;
  const whatsappNumber = listing.seller.whatsapp?.replace(/\D/g, "");

  return (
    <div className="mx-auto max-w-6xl px-4 pt-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(productLd)} />
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(breadcrumbLd)} />

      <nav className="text-sm text-steel-500">
        {listing.category.parent && (
          <>
            <Link href={`/${locale}/${listing.category.parent.slug}`} className="hover:underline">
              {listing.category.parent.name}
            </Link>
            {" / "}
          </>
        )}
        <Link href={`/${locale}/${listing.category.slug}`} className="hover:underline">
          {listing.category.name}
        </Link>
      </nav>

      {listing.status === "SOLD" && (
        <p className="mt-4 rounded-md bg-danger-bg p-4 text-danger">{l.soldNotice}</p>
      )}

      <div className="mt-4 grid gap-8 lg:grid-cols-[1fr_360px]">
        <div>
          <h1 className="text-3xl font-extrabold sm:text-4xl">{listing.title}</h1>
          <p className="mt-1 font-mono text-xs text-steel-500">
            {l.listingNo} {listing.number}
          </p>
          {/* Na telefonie cena od razu pod tytułem; pełna karta kontaktu niżej */}
          <p className="mt-3 font-display text-2xl font-extrabold text-navy-900 lg:hidden">
            <Price locale={locale} dict={dict} listing={listing} withVat />
          </p>

          <div className="relative mt-5 aspect-[4/3] overflow-hidden rounded-lg bg-steel-100">
            {cover ? (
              <Image src={cover.src} alt={cover.alt ?? listing.title} fill priority sizes="(min-width: 1024px) 66vw, 100vw" className="object-cover" />
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-3 text-steel-400">
                <CraneMark className="h-24 w-24" />
                <span>{l.noImage}</span>
              </div>
            )}
          </div>
          {gallery.length > 0 && (
            <div className="mt-3 grid grid-cols-4 gap-2">
              {gallery.map((img, i) => (
                <div key={i} className="relative aspect-[4/3] overflow-hidden rounded-md bg-steel-100">
                  <Image src={img.src} alt={img.alt ?? listing.title} fill sizes="25vw" className="object-cover" />
                </div>
              ))}
            </div>
          )}

          <h2 className="mt-10 text-xl font-bold">{l.description}</h2>
          <div className="mt-3 max-w-none whitespace-pre-line text-steel-700">{listing.description}</div>

          {specs.length > 0 && (
            <>
              <h2 className="mt-10 text-xl font-bold">{l.specs}</h2>
              <dl className="mt-3 divide-y divide-steel-200 rounded-lg border border-steel-200">
                {specs.map(([label, value]) => (
                  <div key={label} className="grid grid-cols-2 gap-4 px-4 py-2.5 text-sm">
                    <dt className="text-steel-500">{label}</dt>
                    <dd className="font-medium text-navy-900">{value}</dd>
                  </div>
                ))}
              </dl>
            </>
          )}
        </div>

        <aside className="lg:sticky lg:top-4 lg:self-start">
          <div className="rounded-lg border border-steel-200 p-5 shadow-sm">
            <p className="text-sm text-steel-500">{l.price}</p>
            <p className="font-display text-3xl font-extrabold text-navy-900">
              <Price locale={locale} dict={dict} listing={listing} withVat />
            </p>
            <dl className="mt-5 space-y-2 text-sm">
              {facts.map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4">
                  <dt className="text-steel-500">{label}</dt>
                  <dd className="text-right font-medium text-navy-900">{value}</dd>
                </div>
              ))}
            </dl>

            {listing.status !== "SOLD" && (
              <div className="mt-6 space-y-2">
                <p className="font-display font-semibold text-navy-900">{l.contactSeller}</p>
                {listing.seller.phone && (
                  <a href={`tel:${listing.seller.phone.replace(/\s/g, "")}`} className="block rounded-md bg-amber px-4 py-3 text-center font-semibold text-navy-950 hover:bg-amber-dark">
                    {l.call} {listing.seller.phone}
                  </a>
                )}
                {whatsappNumber && (
                  <a
                    href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(`${listing.title} (${l.listingNo} ${listing.number})`)}`}
                    className="block rounded-md bg-success px-4 py-3 text-center font-semibold text-white hover:opacity-90"
                  >
                    {l.whatsapp}
                  </a>
                )}
                {listing.seller.email && (
                  <a
                    href={`mailto:${listing.seller.email}?subject=${encodeURIComponent(`${l.listingNo} ${listing.number}: ${listing.title}`)}`}
                    className="block rounded-md border border-navy-700 px-4 py-3 text-center font-semibold text-navy-700 hover:bg-navy-50"
                  >
                    {l.email}
                  </a>
                )}
              </div>
            )}
            <p className="mt-5 border-t border-steel-200 pt-4 text-sm text-steel-500">
              {l.seller}: <span className="font-medium text-navy-900">{listing.seller.name}</span>
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
