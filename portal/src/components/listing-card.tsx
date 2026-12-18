import Image from "next/image";
import Link from "next/link";
import { listingPath, type ListingCard as Card } from "@/lib/catalog";
import type { Dictionary } from "@/lib/dictionaries";
import { countryName, formatNumber } from "@/lib/format";
import type { Locale } from "@/lib/i18n";
import { CraneMark } from "./crane-mark";
import { Price } from "./price";

export function ListingCard({ listing, locale, dict }: { listing: Card; locale: Locale; dict: Dictionary }) {
  const href = listingPath(locale, listing.categorySlug, listing.slug, listing.number);
  const facts = [
    listing.year ? String(listing.year) : null,
    listing.hoursUsed != null ? `${formatNumber(locale, listing.hoursUsed)} h` : null,
    countryName(locale, listing.countryCode),
  ].filter(Boolean);

  return (
    <article className="group overflow-hidden rounded-lg border border-steel-200 bg-white shadow-sm transition hover:shadow-md">
      <Link href={href} className="block">
        <div className="relative aspect-[4/3] bg-steel-100">
          {listing.image ? (
            <Image
              src={listing.image.src}
              alt={listing.image.alt ?? listing.title}
              fill
              sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
              className="object-cover"
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-2 text-steel-400">
              <CraneMark className="h-14 w-14" />
              <span className="text-xs">{dict.listing.noImage}</span>
            </div>
          )}
          {listing.status === "RESERVED" && (
            <span className="absolute top-2 left-2 rounded-sm bg-warning px-2 py-0.5 text-xs font-semibold text-white">
              {dict.listing.statuses.RESERVED}
            </span>
          )}
        </div>
        <div className="p-4">
          <h3 className="font-display text-lg leading-snug font-semibold group-hover:text-navy-500">{listing.title}</h3>
          <p className="mt-1 text-sm text-steel-500">{facts.join(" · ")}</p>
          <p className="mt-3 font-display text-xl font-bold text-navy-900">
            <Price locale={locale} dict={dict} listing={listing} />
          </p>
        </div>
      </Link>
    </article>
  );
}
