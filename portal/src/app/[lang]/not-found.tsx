import Link from "next/link";

// Ten komponent nie dostaje parametrów, więc teksty są w trzech językach naraz.
export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="text-3xl font-extrabold">404</h1>
      <p className="mt-3 text-steel-600">Page not found · Nie znaleziono strony · Seite nicht gefunden</p>
      <Link href="/" className="mt-6 inline-block rounded-md bg-amber px-5 py-3 font-semibold text-navy-950">
        Home
      </Link>
    </div>
  );
}
