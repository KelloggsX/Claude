import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { getAdminListings } from "@/lib/admin-data";
import { formatPrice } from "@/lib/format";
import { logout } from "./actions";

const STATUS_LABEL: Record<string, string> = {
  DRAFT: "Szkic",
  ACTIVE: "Aktywne",
  RESERVED: "Rezerwacja",
  SOLD: "Sprzedane",
  ARCHIVED: "Archiwum",
};

export default function AdminHome({ searchParams }: PageProps<"/admin">) {
  return (
    <main className="mx-auto max-w-3xl px-4 pb-24 pt-4">
      <Suspense fallback={<p className="text-steel-500">Ładowanie…</p>}>
        <Listings searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Listings({ searchParams }: { searchParams: PageProps<"/admin">["searchParams"] }) {
  await requireAdmin();
  const { saved } = await searchParams;
  const listings = await getAdminListings();
  return (
    <>
      <header className="mb-4 flex items-center justify-between gap-2">
        <h1 className="text-xl font-extrabold text-navy-900">Ogłoszenia ({listings.length})</h1>
        <div className="flex gap-2">
          <Link href="/" className="rounded-md border border-steel-300 px-3 py-2 text-sm">Portal</Link>
          <Link href="/admin/company" className="rounded-md border border-steel-300 px-3 py-2 text-sm">Firma</Link>
          <form action={logout}>
            <button className="rounded-md border border-steel-300 px-3 py-2 text-sm">Wyloguj</button>
          </form>
        </div>
      </header>
      {saved && <p className="mb-3 rounded-md bg-success-bg p-3 text-sm text-success">Zapisano. Zmiany są już widoczne na portalu.</p>}
      <ul className="divide-y divide-steel-200 overflow-hidden rounded-lg border border-steel-200 bg-white">
        {listings.map((l) => (
          <li key={l.id}>
            <Link href={`/admin/listings/${l.id}`} className="flex items-center gap-3 p-3 active:bg-steel-100">
              <div className="h-14 w-20 shrink-0 overflow-hidden rounded bg-steel-100">
                {l.image && <img src={l.image} alt="" className="h-full w-full object-cover" />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-navy-900">{l.title}</p>
                <p className="text-sm text-steel-500">
                  nr {l.number} · {STATUS_LABEL[l.status] ?? l.status}
                  {l.priceAmount != null && ` · ${formatPrice("pl", l.priceAmount, l.currency)}`}
                </p>
              </div>
            </Link>
          </li>
        ))}
        {listings.length === 0 && <li className="p-6 text-center text-steel-500">Brak ogłoszeń</li>}
      </ul>
      <Link
        href="/admin/listings/new"
        className="fixed inset-x-4 bottom-4 mx-auto block max-w-3xl rounded-full bg-amber py-4 text-center font-bold text-navy-900 shadow-lg"
      >
        + Dodaj maszynę
      </Link>
    </>
  );
}
