# Portal maszyn (Machinora — nazwa robocza)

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
cp .env.example .env          # uzupełnij DATABASE_URL, ADMIN_PASSWORD, AUTH_SECRET
npm install                   # generuje też klienta Prisma
npm run db:migrate            # tworzy tabele
npm run db:seed               # kategorie EN/PL/DE (+ 5 przykładowych ogłoszeń przy SEED_SAMPLE_LISTINGS=1)
npm run dev                   # http://localhost:3000, panel: http://localhost:3000/admin
```

## Panel /admin

Logowanie jednym hasłem (`ADMIN_PASSWORD`), sesja w podpisanym ciasteczku na 30 dni. Działa jak aplikacja
na telefonie (manifest PWA): lista ogłoszeń, dodawanie i edycja ze zdjęciami (zmniejszane w przeglądarce do
2000 px, zapisywane w `UPLOAD_DIR`, serwowane przez `/media/...`), status (szkic, aktywne, rezerwacja,
sprzedane, archiwum), dane kontaktowe firmy, opcjonalne tłumaczenie PL → EN/DE przez DeepL (`DEEPL_API_KEY`).
Po zapisie cache katalogu jest odświeżany od razu.

## Wdrożenie

`Dockerfile` + `docker-compose.yml` (aplikacja + PostgreSQL 16, trwałe wolumeny na bazę i zdjęcia) dla
Coolify na serwerze Hetzner. Build Next.js robi się przy starcie kontenera (`docker-entrypoint.sh`), bo
prerenderowanie potrzebuje bazy. Instrukcja dla właściciela: [WDROZENIE.md](WDROZENIE.md).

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

1. Formularz zapytania od kupca i skrzynka zapytań w panelu.
2. Zdjęcia w Cloudflare R2 zamiast dysku serwera (przy większej liczbie ogłoszeń).
3. Filtry (marka, rok, cena, motogodziny) i wyszukiwarka.
4. Przekierowania 301 starych slugów w `proxy.ts`.
