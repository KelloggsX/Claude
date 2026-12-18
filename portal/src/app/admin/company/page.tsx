import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { saveCompany } from "../actions";

const input = "mt-1 w-full rounded-md border border-steel-300 bg-white px-3 py-2.5 text-base";

export default function CompanyPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 pb-10 pt-4">
      <Suspense fallback={<p className="text-steel-500">Ładowanie…</p>}>
        <CompanyForm />
      </Suspense>
    </main>
  );
}

async function CompanyForm() {
  await requireAdmin();
  const seller = await db.seller.findFirst({ orderBy: { createdAt: "asc" } });
  if (!seller) return <p>Brak sprzedawcy w bazie.</p>;
  const fields = [
    ["name", "Nazwa firmy", seller.name],
    ["phone", "Telefon (np. +48 600 000 000)", seller.phone],
    ["whatsapp", "WhatsApp (numer z kierunkowym)", seller.whatsapp],
    ["email", "E-mail do zapytań", seller.email],
    ["city", "Miasto", seller.city],
    ["website", "Strona www", seller.website],
  ] as const;
  return (
    <form action={saveCompany} className="space-y-4">
      <header className="flex items-center justify-between">
        <Link href="/admin" className="text-sm text-navy-500">← Ogłoszenia</Link>
        <h1 className="text-lg font-extrabold text-navy-900">Dane kontaktowe</h1>
      </header>
      <p className="text-sm text-steel-600">Te dane widzą kupujący przy każdym ogłoszeniu.</p>
      <div className="space-y-3 rounded-lg border border-steel-200 bg-white p-4">
        {fields.map(([name, label, value]) => (
          <label key={name} className="block text-sm text-steel-600">
            {label}
            <input name={name} defaultValue={value ?? ""} required={name === "name"} className={input} />
          </label>
        ))}
      </div>
      <button className="w-full rounded-full bg-amber py-4 font-bold text-navy-900">Zapisz</button>
    </form>
  );
}
