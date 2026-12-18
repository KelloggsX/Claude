import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { ListingCard } from "@/components/listing-card";
import { findCategoryBySlug, getCategories, getListingsInCategory } from "@/lib/catalog";
import { getDictionary, getLocale } from "@/lib/dictionaries";
import { absoluteUrl, jsonLd, languageAlternates } from "@/lib/site";

// Znane adresy są prerenderowane w buildzie (pełny HTML, poprawne kody odpowiedzi).
// Nowe adresy renderują się na żądanie; brak strony = 404 z noindex w treści.
export const instant = false;

export async function generateStaticParams() {
  const categories = await getCategories(await getLocale());
  const result = categories.map((c) => ({ category: c.slug }));
  return result.length > 0 ? result : [{ category: "__placeholder__" }];
}

async function resolveCategory(slug: string) {
  const locale = await getLocale();
  const category = await findCategoryBySlug(locale, decodeURIComponent(slug));
  if (!category) notFound();
  return { locale, category };
}

export async function generateMetadata({ params }: PageProps<"/[lang]/[category]">): Promise<Metadata> {
  const { category: slug } = await params;
  const { locale, category } = await resolveCategory(slug);
  return {
    title: category.name,
    description: category.description ?? undefined,
    alternates: {
      canonical: `/${locale}/${category.slug}`,
      languages: languageAlternates((l) => (category.slugs[l] ? `/${l}/${category.slugs[l]}` : null)),
    },
  };
}

export default async function CategoryPage({ params }: PageProps<"/[lang]/[category]">) {
  const { category: slug } = await params;
  const { locale, category } = await resolveCategory(slug);
  // Slug z innego języka (np. po przełączeniu języka) → właściwy adres
  if (category.slug !== decodeURIComponent(slug)) permanentRedirect(`/${locale}/${category.slug}`);

  const [dict, categories, listings] = await Promise.all([
    getDictionary(locale),
    getCategories(locale),
    getListingsInCategory(locale, category.id),
  ]);
  const parent = categories.find((c) => c.id === category.parentId);
  const children = categories.filter((c) => c.parentId === category.id);

  const breadcrumbs = [
    { name: "Home", path: `/${locale}` },
    ...(parent ? [{ name: parent.name, path: `/${locale}/${parent.slug}` }] : []),
    { name: category.name, path: `/${locale}/${category.slug}` },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 pt-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: breadcrumbs.map((b, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: b.name,
            item: absoluteUrl(b.path),
          })),
        })}
      />
      {parent && (
        <Link href={`/${locale}/${parent.slug}`} className="text-sm text-navy-500 hover:underline">
          {parent.name}
        </Link>
      )}
      <h1 className="text-3xl font-extrabold sm:text-4xl">{category.name}</h1>
      {category.description && <p className="mt-3 max-w-3xl text-steel-600">{category.description}</p>}

      {children.length > 0 && (
        <ul className="mt-6 flex flex-wrap gap-2">
          {children.map((c) => (
            <li key={c.id}>
              <Link
                href={`/${locale}/${c.slug}`}
                className="inline-block rounded-full border border-steel-300 px-3 py-1.5 text-sm hover:border-amber hover:bg-steel-50"
              >
                {c.name} <span className="text-steel-400">({c.activeCount})</span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {listings.length === 0 ? (
        <p className="mt-10 rounded-lg bg-steel-50 p-6 text-steel-600">{dict.listing.empty}</p>
      ) : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {listings.map((listing) => (
            <ListingCard key={listing.id} listing={listing} locale={locale} dict={dict} />
          ))}
        </div>
      )}
    </div>
  );
}
