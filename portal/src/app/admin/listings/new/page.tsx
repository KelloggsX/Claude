import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { getAdminCategories } from "@/lib/admin-data";
import { ListingForm } from "../listing-form";

export default function NewListingPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 pb-28 pt-4">
      <Suspense fallback={<p className="text-steel-500">Ładowanie…</p>}>
        <NewListing />
      </Suspense>
    </main>
  );
}

async function NewListing() {
  await requireAdmin();
  const categories = await getAdminCategories();
  return <ListingForm categories={categories} translationEnabled={!!process.env.DEEPL_API_KEY} />;
}
