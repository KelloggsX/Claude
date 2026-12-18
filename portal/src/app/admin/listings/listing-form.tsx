"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import type { AdminCategory, ListingFormValues } from "@/lib/admin-data";
import { deleteListing, saveListing, translate } from "../actions";

const LOCALES = [
  { code: "pl", label: "Polski" },
  { code: "en", label: "English" },
  { code: "de", label: "Deutsch" },
] as const;

// Parametry techniczne (klucze takie same jak w słownikach portalu)
const ATTRIBUTES = [
  { key: "maxLoadKg", label: "Udźwig maks.", unit: "kg" },
  { key: "tipLoadKg", label: "Udźwig na końcu wysięgnika", unit: "kg" },
  { key: "jibLengthM", label: "Długość wysięgnika", unit: "m" },
  { key: "hookHeightM", label: "Wysokość pod hakiem", unit: "m" },
  { key: "powerKw", label: "Moc silnika", unit: "kW" },
  { key: "weightKg", label: "Masa", unit: "kg" },
  { key: "throughputTph", label: "Wydajność", unit: "t/h" },
  { key: "maxDiameterCm", label: "Maks. średnica drewna", unit: "cm" },
  { key: "drive", label: "Napęd", unit: "" },
  { key: "chassis", label: "Podwozie", unit: "" },
];

const empty: ListingFormValues = {
  categoryId: "",
  brand: "",
  model: "",
  year: "",
  hoursUsed: "",
  condition: "USED",
  status: "ACTIVE",
  priceType: "NEGOTIABLE",
  priceAmount: "",
  currency: "EUR",
  vatIncluded: false,
  countryCode: "PL",
  city: "",
  featured: false,
  attributes: {},
  translations: { pl: { title: "", description: "" }, en: { title: "", description: "" }, de: { title: "", description: "" } },
  images: [],
};

/** Zmniejsza zdjęcie z telefonu do max 2000 px (JPEG), żeby szybko się wysyłało. */
async function resizeImage(file: File): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return await new Promise((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob"))), "image/jpeg", 0.85),
    );
  } catch {
    return file; // np. stara przeglądarka: wysyłamy oryginał
  }
}

const input = "mt-1 w-full rounded-md border border-steel-300 bg-white px-3 py-2.5 text-base";
const labelCls = "block text-sm text-steel-600";

export function ListingForm({
  categories,
  initial,
  translationEnabled,
}: {
  categories: AdminCategory[];
  initial?: ListingFormValues;
  translationEnabled: boolean;
}) {
  const [v, setV] = useState<ListingFormValues>(initial ?? empty);
  const [tab, setTab] = useState<"pl" | "en" | "de">("pl");
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(0);
  const [pending, startTransition] = useTransition();

  const set = <K extends keyof ListingFormValues>(key: K, value: ListingFormValues[K]) =>
    setV((prev) => ({ ...prev, [key]: value }));
  const setTr = (locale: "pl" | "en" | "de", field: "title" | "description", value: string) =>
    setV((prev) => ({
      ...prev,
      translations: { ...prev.translations, [locale]: { ...prev.translations[locale], [field]: value } },
    }));

  async function onFiles(files: FileList | null) {
    if (!files) return;
    setError(null);
    const list = Array.from(files);
    setUploading((n) => n + list.length);
    for (const file of list) {
      try {
        const body = new FormData();
        body.append("file", await resizeImage(file), "photo.jpg");
        const res = await fetch("/api/admin/upload", { method: "POST", body });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error ?? "Błąd wysyłania");
        setV((prev) => ({ ...prev, images: [...prev.images, json.src] }));
      } catch (e) {
        setError(e instanceof Error ? e.message : "Błąd wysyłania zdjęcia");
      } finally {
        setUploading((n) => n - 1);
      }
    }
  }

  function moveImage(index: number, delta: number) {
    setV((prev) => {
      const images = [...prev.images];
      const target = index + delta;
      if (target < 0 || target >= images.length) return prev;
      [images[index], images[target]] = [images[target], images[index]];
      return { ...prev, images };
    });
  }

  function onTranslate(target: "en" | "de") {
    startTransition(async () => {
      setError(null);
      const [title, description] = await Promise.all([
        translate(v.translations.pl.title, target),
        translate(v.translations.pl.description, target),
      ]);
      if (title.error || description.error) return setError(title.error ?? description.error ?? null);
      setTr(target, "title", title.text ?? "");
      setTr(target, "description", description.text ?? "");
    });
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (uploading > 0) return setError("Poczekaj, aż zdjęcia się wyślą");
    startTransition(async () => {
      setError(null);
      const result = await saveListing(v);
      if (result?.error) setError(result.error);
    });
  }

  function onDelete() {
    if (!v.id || !window.confirm("Usunąć to ogłoszenie na stałe?")) return;
    startTransition(() => deleteListing(v.id!));
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <header className="flex items-center justify-between">
        <Link href="/admin" className="text-sm text-navy-500">← Ogłoszenia</Link>
        <h1 className="text-lg font-extrabold text-navy-900">
          {v.id ? `Ogłoszenie nr ${v.number}` : "Nowa maszyna"}
        </h1>
      </header>

      <section className="space-y-3 rounded-lg border border-steel-200 bg-white p-4">
        <h2 className="font-bold text-navy-900">Zdjęcia</h2>
        <div className="grid grid-cols-3 gap-2">
          {v.images.map((src, i) => (
            <div key={src} className="relative aspect-[4/3] overflow-hidden rounded bg-steel-100">
              <img src={src} alt="" className="h-full w-full object-cover" />
              {i === 0 && <span className="absolute left-1 top-1 rounded bg-amber px-1.5 text-xs font-bold">Główne</span>}
              <div className="absolute inset-x-0 bottom-0 flex justify-between bg-black/50 text-white">
                <button type="button" onClick={() => moveImage(i, -1)} className="px-2 py-1" aria-label="W lewo">◀</button>
                <button
                  type="button"
                  onClick={() => set("images", v.images.filter((x) => x !== src))}
                  className="px-2 py-1"
                  aria-label="Usuń"
                >
                  ✕
                </button>
                <button type="button" onClick={() => moveImage(i, 1)} className="px-2 py-1" aria-label="W prawo">▶</button>
              </div>
            </div>
          ))}
          {Array.from({ length: uploading }).map((_, i) => (
            <div key={`u${i}`} className="flex aspect-[4/3] items-center justify-center rounded bg-steel-100 text-sm text-steel-500">
              Wysyłanie…
            </div>
          ))}
        </div>
        <label className="block cursor-pointer rounded-md border-2 border-dashed border-steel-300 p-4 text-center text-navy-700">
          + Dodaj zdjęcia (aparat lub galeria)
          <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => { onFiles(e.target.files); e.target.value = ""; }} />
        </label>
      </section>

      <section className="space-y-3 rounded-lg border border-steel-200 bg-white p-4">
        <h2 className="font-bold text-navy-900">Maszyna</h2>
        <label className={labelCls}>
          Kategoria *
          <select required value={v.categoryId} onChange={(e) => set("categoryId", e.target.value)} className={input}>
            <option value="">— wybierz —</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.label}</option>
            ))}
          </select>
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className={labelCls}>Marka<input value={v.brand} onChange={(e) => set("brand", e.target.value)} className={input} /></label>
          <label className={labelCls}>Model<input value={v.model} onChange={(e) => set("model", e.target.value)} className={input} /></label>
          <label className={labelCls}>Rok<input inputMode="numeric" value={v.year} onChange={(e) => set("year", e.target.value)} className={input} /></label>
          <label className={labelCls}>Motogodziny<input inputMode="numeric" value={v.hoursUsed} onChange={(e) => set("hoursUsed", e.target.value)} className={input} /></label>
          <label className={labelCls}>
            Stan
            <select value={v.condition} onChange={(e) => set("condition", e.target.value)} className={input}>
              <option value="USED">Używana</option>
              <option value="NEW">Nowa</option>
              <option value="REFURBISHED">Po remoncie</option>
              <option value="FOR_PARTS">Na części</option>
            </select>
          </label>
          <label className={labelCls}>
            Status ogłoszenia
            <select value={v.status} onChange={(e) => set("status", e.target.value)} className={input}>
              <option value="ACTIVE">Aktywne (widoczne)</option>
              <option value="DRAFT">Szkic (ukryte)</option>
              <option value="RESERVED">Rezerwacja</option>
              <option value="SOLD">Sprzedane</option>
              <option value="ARCHIVED">Archiwum (ukryte)</option>
            </select>
          </label>
          <label className={labelCls}>Miasto<input value={v.city} onChange={(e) => set("city", e.target.value)} className={input} /></label>
          <label className={labelCls}>Kraj (kod)<input maxLength={2} value={v.countryCode} onChange={(e) => set("countryCode", e.target.value.toUpperCase())} className={input} /></label>
        </div>
      </section>

      <section className="space-y-3 rounded-lg border border-steel-200 bg-white p-4">
        <h2 className="font-bold text-navy-900">Cena</h2>
        <div className="grid grid-cols-2 gap-3">
          <label className={labelCls}>
            Rodzaj ceny
            <select value={v.priceType} onChange={(e) => set("priceType", e.target.value)} className={input}>
              <option value="NEGOTIABLE">Do negocjacji</option>
              <option value="FIXED">Stała</option>
              <option value="ON_REQUEST">Na zapytanie</option>
            </select>
          </label>
          <label className={labelCls}>
            Waluta
            <select value={v.currency} onChange={(e) => set("currency", e.target.value)} className={input}>
              <option>EUR</option>
              <option>PLN</option>
              <option>USD</option>
            </select>
          </label>
          {v.priceType !== "ON_REQUEST" && (
            <label className={`${labelCls} col-span-2`}>
              Cena netto
              <input inputMode="decimal" value={v.priceAmount} onChange={(e) => set("priceAmount", e.target.value)} className={input} />
            </label>
          )}
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={v.vatIncluded} onChange={(e) => set("vatIncluded", e.target.checked)} className="h-5 w-5" />
          Cena zawiera VAT
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={v.featured} onChange={(e) => set("featured", e.target.checked)} className="h-5 w-5" />
          Wyróżnij na stronie głównej
        </label>
      </section>

      <section className="space-y-3 rounded-lg border border-steel-200 bg-white p-4">
        <h2 className="font-bold text-navy-900">Opis</h2>
        <div className="flex gap-1 rounded-md bg-steel-100 p-1">
          {LOCALES.map((l) => (
            <button
              key={l.code}
              type="button"
              onClick={() => setTab(l.code)}
              className={`flex-1 rounded py-2 text-sm font-medium ${tab === l.code ? "bg-white text-navy-900 shadow" : "text-steel-600"}`}
            >
              {l.label}
            </button>
          ))}
        </div>
        <label className={labelCls}>
          Tytuł (puste = utworzy się z marki, modelu, kategorii i roku)
          <input value={v.translations[tab].title} onChange={(e) => setTr(tab, "title", e.target.value)} className={input} />
        </label>
        <label className={labelCls}>
          Opis {tab !== "pl" && "(puste = pokaże się opis polski)"}
          <textarea rows={8} value={v.translations[tab].description} onChange={(e) => setTr(tab, "description", e.target.value)} className={input} />
        </label>
        {tab !== "pl" && translationEnabled && (
          <button type="button" disabled={pending} onClick={() => onTranslate(tab)} className="rounded-md border border-navy-300 px-3 py-2 text-sm text-navy-700">
            Przetłumacz z polskiego
          </button>
        )}
      </section>

      <section className="space-y-3 rounded-lg border border-steel-200 bg-white p-4">
        <h2 className="font-bold text-navy-900">Parametry techniczne (opcjonalnie)</h2>
        <div className="grid grid-cols-2 gap-3">
          {ATTRIBUTES.map((a) => (
            <label key={a.key} className={labelCls}>
              {a.label} {a.unit && `(${a.unit})`}
              <input
                inputMode={a.unit ? "decimal" : "text"}
                value={v.attributes[a.key] ?? ""}
                onChange={(e) => set("attributes", { ...v.attributes, [a.key]: e.target.value })}
                className={input}
              />
            </label>
          ))}
        </div>
      </section>

      {error && <p className="rounded-md bg-danger-bg p-3 text-danger">{error}</p>}

      {v.id && (
        <button type="button" onClick={onDelete} disabled={pending} className="text-sm text-danger underline">
          Usuń ogłoszenie
        </button>
      )}

      <div className="fixed inset-x-0 bottom-0 border-t border-steel-200 bg-white/95 p-3 backdrop-blur">
        <button
          type="submit"
          disabled={pending || uploading > 0}
          className="mx-auto block w-full max-w-3xl rounded-full bg-amber py-4 font-bold text-navy-900 disabled:opacity-60"
        >
          {pending ? "Zapisywanie…" : uploading > 0 ? "Wysyłanie zdjęć…" : "Zapisz"}
        </button>
      </div>
    </form>
  );
}
