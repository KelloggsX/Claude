# Portal maszyn (GEP Machinery — nazwa robocza)

Wielojęzyczny portal ogłoszeń maszyn: żurawie wszystkich typów, maszyny do recyklingu, rębaki,
maszyny do obróbki metalu, maszyny budowlane oraz części. Na start ogłoszenia wystawia tylko
GEP Poland; model danych jest gotowy na wielu sprzedawców.

## Stack

- **Next.js 16** (App Router, Cache Components, Turbopack), TypeScript, Tailwind CSS 4
- **Języki:** `/en` (domyślny), `/pl`, `/de` — routing `app/[lang]`, słowniki w `src/dictionaries`,
  przetłumaczone slugi kategorii i ogłoszeń, hreflang, x-default
- **Baza:** PostgreSQL + Prisma 7 (`prisma/schema.prisma`)
- **SEO:** `sitemap.xml` z wersjami językowymi, `robots.txt`, JSON-LD (`Product`, `Offer`,
  `BreadcrumbList`, `Organization`), adresy kanoniczne
- **Wygląd:** kolory i fonty (Archivo, IBM Plex) z projektu `GEP Poland Website.html`

## Uruchomienie lokalne

Wymagany Node.js 22+ i PostgreSQL 16+.

```bash
cd portal
cp .env.example .env          # uzupełnij DATABASE_URL
npm install                   # generuje też klienta Prisma
npm run db:migrate            # tworzy tabele
npm run db:seed               # kategorie EN/PL/DE + 5 PRZYKŁADOWYCH ogłoszeń
npm run dev                   # http://localhost:3000
```

Build produkcyjny (`npm run build`) potrzebuje działającej bazy, bo prerenderuje strony
kategorii i ogłoszeń.

## Struktura

| Ścieżka | Co zawiera |
| --- | --- |
| `src/app/[lang]/page.tsx` | Strona główna |
| `src/app/[lang]/[category]/page.tsx` | Lista maszyn w kategorii (z podkategoriami) |
| `src/app/[lang]/[category]/[listing]/page.tsx` | Strona ogłoszenia, np. `/en/tower-cranes/liebherr-71-ec-b-5-2008-1` |
| `src/proxy.ts` | Przekierowanie `/` na język przeglądarki |
| `src/lib/catalog.ts` | Odczyt katalogu z bazy, cache (`"use cache"`, tag `catalog`) |
| `src/dictionaries/*.json` | Teksty interfejsu w 3 językach |
| `prisma/seed.ts` | Drzewo kategorii i dane przykładowe |

## Model danych w skrócie

`Listing` należy do `Seller` (firmy), a nie do `User`. Użytkownik łączy się z firmą przez
`SellerMember`. Teksty ogłoszeń i kategorii są w tabelach `*Translation` (jeden wiersz na język).
Parametry techniczne zależne od kategorii (udźwig, wysięg, moc...) leżą w polu JSON `attributes`.

## Następne kroki

1. Panel `/admin` jako PWA: logowanie, dodawanie i edycja ogłoszeń z telefonu, zdjęcia do Cloudflare R2.
2. Tłumaczenie opisu jednym przyciskiem (PL → EN/DE) i skrzynka zapytań od kupców.
3. Filtry (marka, rok, cena, motogodziny) i wyszukiwarka.
4. Przekierowania 301 starych slugów w `proxy.ts` oraz wdrożenie na serwer (Hetzner + Coolify).
