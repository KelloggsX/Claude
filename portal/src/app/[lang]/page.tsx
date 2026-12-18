import Link from "next/link";
import { ListingCard } from "@/components/listing-card";
import { getCategories, getFeaturedListings } from "@/lib/catalog";
import { getDictionary, getLocale } from "@/lib/dictionaries";
import { plural } from "@/lib/format";
import { absoluteUrl, jsonLd, siteName } from "@/lib/site";

export default async function HomePage() {
  const locale = await getLocale();
  const [dict, categories, featured] = await Promise.all([
    getDictionary(locale),
    getCategories(locale),
    getFeaturedListings(locale),
  ]);
  const topLevel = categories.filter((c) => !c.parentId);
  const firstCategory = topLevel.find((c) => c.activeCount > 0) ?? topLevel[0];

  const organization = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: siteName,
    url: absoluteUrl(`/${locale}`),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(organization)} />

      <section className="bg-navy-900 text-white">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:py-20">
          <p className="font-mono text-xs tracking-widest text-amber uppercase">{dict.home.eyebrow}</p>
          <h1 className="mt-3 max-w-3xl text-4xl font-extrabold text-white sm:text-5xl">{dict.home.title}</h1>
          <p className="mt-4 max-w-2xl text-lg text-navy-100">{dict.home.lead}</p>
          {firstCategory && (
            <Link
              href={`/${locale}/${firstCategory.slug}`}
              className="mt-8 inline-block rounded-md bg-amber px-5 py-3 font-semibold text-navy-950 hover:bg-amber-dark"
            >
              {dict.home.browse}
            </Link>
          )}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-12">
        <h2 className="text-2xl font-bold">{dict.home.categoriesTitle}</h2>
        <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {topLevel.map((c) => (
            <li key={c.id}>
              <Link
                href={`/${locale}/${c.slug}`}
                className="flex h-full flex-col justify-between rounded-lg border border-steel-200 bg-steel-50 p-4 hover:border-amber hover:bg-white"
              >
                <span className="font-display font-semibold text-navy-900">{c.name}</span>
                <span className="mt-3 text-sm text-steel-500">
                  {plural(locale, c.activeCount, dict.home.machines)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-12">
        <h2 className="text-2xl font-bold">{dict.home.featuredTitle}</h2>
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((listing) => (
            <ListingCard key={listing.id} listing={listing} locale={locale} dict={dict} />
          ))}
        </div>
      </section>
    </>
  );
}
