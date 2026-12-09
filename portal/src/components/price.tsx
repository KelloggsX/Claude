import type { Dictionary } from "@/lib/dictionaries";
import { formatPrice } from "@/lib/format";
import type { Locale } from "@/lib/i18n";
import type { ListingCard } from "@/lib/catalog";

type Props = {
  locale: Locale;
  dict: Dictionary;
  listing: Pick<ListingCard, "priceType" | "priceAmount" | "currency" | "vatIncluded">;
  withVat?: boolean;
};

export function Price({ locale, dict, listing, withVat }: Props) {
  if (listing.priceType === "ON_REQUEST" || listing.priceAmount == null) {
    return <span>{dict.listing.priceOnRequest}</span>;
  }
  return (
    <span>
      {formatPrice(locale, listing.priceAmount, listing.currency)}
      {withVat && (
        <span className="ml-1 text-sm font-normal text-steel-500">
          {listing.vatIncluded ? dict.listing.vatIncluded : dict.listing.vatExcluded}
          {listing.priceType === "NEGOTIABLE" && `, ${dict.listing.negotiable}`}
        </span>
      )}
    </span>
  );
}
