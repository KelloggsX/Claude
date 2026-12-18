# Uruchomienie portalu na serwerze — instrukcja krok po kroku

Czas: ok. 1 godzina. Koszt: serwer ok. 5–8 € miesięcznie + domena ok. 10–15 € rocznie.
Wszystko robisz w przeglądarce, jedyna komenda to wklejenie jednej linijki w konsoli serwera.

## Co musisz zrobić sam (kupić i ustawić)

1. **Serwer** w Hetzner Cloud (konto + karta).
2. **Domena**, np. machinora.com (nazwa robocza, można później zmienić).
3. **Hasło do panelu** — wymyśl długie hasło (min. 12 znaków) i zapisz je w menedżerze haseł.
4. **Zatwierdzenie zmian w GitHub** (merge pull requesta), żeby serwer pobrał gotowy kod.

## Krok 1. Zatwierdź kod w GitHub

Otwórz pull request z panelem i konfiguracją wdrożenia i kliknij **Merge pull request**.
Od tej chwili kod portalu jest w gałęzi `main`.

## Krok 2. Kup serwer w Hetzner

1. Załóż konto na https://console.hetzner.cloud (wymaga weryfikacji, czasem trwa kilka godzin).
2. **New project** → **Add server**:
   - Lokalizacja: **Falkenstein** lub **Nuremberg** (Niemcy, blisko klientów z UE),
   - Obraz: **Ubuntu 24.04**,
   - Typ: najtańszy **x86 z 4 GB RAM** (np. linia CX lub CPX, 2 vCPU, 4 GB RAM, 40 GB dysku),
   - zaznacz **Backups** (+20% ceny, codzienna kopia całego serwera — warto),
   - SSH key możesz pominąć, hasło roota przyjdzie e-mailem.
3. Zapisz **adres IP** serwera (np. 49.12.xxx.xxx).

## Krok 3. Zainstaluj Coolify (panel do wdrażania)

1. W konsoli Hetzner kliknij serwer → ikona **>_ Console** (otwiera się terminal w przeglądarce).
2. Zaloguj się jako `root` hasłem z e-maila.
3. Wklej i zatwierdź Enterem:

   ```
   curl -fsSL https://cdn.coollabs.io/coolify/install.sh | sudo bash
   ```

4. Po kilku minutach otwórz w przeglądarce `http://ADRES_IP:8000` i załóż konto administratora Coolify
   (zapisz hasło). Kreator zapyta o serwer — wybierz **This machine / localhost**.

## Krok 4. Podłącz domenę

U rejestratora domeny (albo w Cloudflare, jeśli tam przeniesiesz DNS) dodaj rekordy:

| Typ | Nazwa | Wartość |
| --- | --- | --- |
| A | `@` (sama domena) | ADRES_IP serwera |
| A | `www` | ADRES_IP serwera |

W Cloudflare ustaw na razie szarą chmurkę (**DNS only**), żeby certyfikat HTTPS wystawił się bez problemu.
Nie masz jeszcze domeny? Pomiń ten krok — Coolify da tymczasowy adres typu `http://xxx.ADRES_IP.sslip.io`.

## Krok 5. Wdróż portal w Coolify

1. **Sources** (lub Settings → GitHub) → **+ Add** → **GitHub App** → postępuj według kreatora
   i daj dostęp do repozytorium **KelloggsX/Claude**.
2. **Projects** → **+ Add** → nazwa „Machinora” → **Production** → **+ New Resource** →
   **Private Repository (with GitHub App)** → wybierz repozytorium **Claude**, gałąź **main**.
3. Ustaw:
   - **Build Pack:** `Docker Compose`
   - **Base Directory:** `/portal`
   - **Docker Compose Location:** `/docker-compose.yml`
   → **Continue**.
4. Zakładka **Environment Variables** — uzupełnij:
   - `SITE_URL` = `https://twojadomena.com` (albo tymczasowy adres sslip.io),
   - `ADMIN_PASSWORD` = Twoje hasło do panelu,
   - `SITE_NAME` = `Machinora` (tu w przyszłości zmienisz nazwę),
   - `DEEPL_API_KEY` = zostaw puste (opcjonalnie później, do automatycznego tłumaczenia).
   Pozostałe hasła (baza, sekret sesji) Coolify wygeneruje sam.
5. W ustawieniach usługi **app** w polu **Domains** wpisz `https://twojadomena.com:3000,https://www.twojadomena.com:3000`
   (port 3000 to port wewnątrz kontenera — odwiedzający nadal wchodzą zwykłym `https://twojadomena.com`).
   Bez domeny kliknij **Generate Domain**.
6. Kliknij **Deploy**. Pierwsze uruchomienie trwa 3–6 minut (budowa obrazu i strony).
   Gdy status zmieni się na **Running (healthy)**, portal działa.

## Krok 6. Pierwsze logowanie i dane firmy

1. Na telefonie otwórz `https://twojadomena.com/admin` i zaloguj się hasłem `ADMIN_PASSWORD`.
2. Dodaj panel do ekranu głównego (Safari: Udostępnij → Do ekranu początkowego; Chrome: ⋮ → Dodaj do ekranu głównego).
3. Kliknij **Firma** i wpisz telefon, WhatsApp i e-mail — te dane widzą kupujący przy ogłoszeniach.
4. **+ Dodaj maszynę**: zdjęcia z aparatu lub galerii (pierwsze to zdjęcie główne, strzałkami zmieniasz kolejność),
   kategoria, marka, model, rok, cena, opis po polsku. Zakładki English/Deutsch: tytuł robi się sam,
   opis można przetłumaczyć (pusty = pokaże się polski). **Zapisz** — ogłoszenie od razu jest na portalu w 3 językach.

## Krok 7. Google (po uruchomieniu na docelowej domenie)

1. https://search.google.com/search-console → **Dodaj usługę** → domena → potwierdź rekordem TXT w DNS.
2. **Mapy witryn** → wpisz `sitemap.xml` → Prześlij.

## Kolejne aktualizacje

Każda zmiana zatwierdzona w gałęzi `main` → w Coolify przycisk **Redeploy**
(albo włącz **Auto Deploy** w ustawieniach aplikacji). Zdjęcia i baza zostają (trwałe wolumeny).

## Gdy coś nie działa

- Coolify → aplikacja → **Logs** (usługa `app`). Komunikat `SITE_URL` / `ADMIN_PASSWORD` = brak zmiennej z kroku 5.4.
- Nie wystawia się HTTPS: sprawdź rekordy A (krok 4) i czy w Cloudflare jest szara chmurka.
- Zmiana nazwy portalu: zmień `SITE_NAME` (i ewentualnie `SITE_URL`) → **Redeploy**.
