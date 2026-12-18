import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { getAdminCategories, getListingForm } from "@/lib/admin-data";
import { ListingForm } from "../listing-form";

export default function EditListingPage({ params }: PageProps<"/admin/listings/[id]">) {
  return (
    <main className="mx-auto max-w-3xl px-4 pb-28 pt-4">
      <Suspense fallback={<p className="text-steel-500">Ładowanie…</p>}>
        <EditListing params={params} />
      </Suspense>
    </main>
  );
}

async function EditListing({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const [categories, listing] = await Promise.all([getAdminCategories(), getListingForm(id)]);
  if (!listing) notFound();
  return <ListingForm categories={categories} initial={listing} translationEnabled={!!process.env.DEEPL_API_KEY} />;
}
