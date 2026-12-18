import { match } from "@formatjs/intl-localematcher";
import Negotiator from "negotiator";
import { NextResponse, type NextRequest } from "next/server";
import { defaultLocale, locales } from "@/lib/i18n";

function preferredLocale(request: NextRequest) {
  const headers = { "accept-language": request.headers.get("accept-language") ?? "" };
  const languages = new Negotiator({ headers }).languages();
  try {
    return match(languages, [...locales], defaultLocale);
  } catch {
    return defaultLocale;
  }
}

/** Adres bez prefiksu języka (np. "/") przekierowuje na wersję w języku przeglądarki. */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasLocale = locales.some((l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`));
  if (hasLocale) return;

  const url = request.nextUrl.clone();
  url.pathname = `/${preferredLocale(request)}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  // Pomija pliki Next.js, API, panel /admin, zdjęcia /media, sitemapę, robots.txt, manifest i pliki z rozszerzeniem
  matcher: ["/((?!_next|api|admin|media|sitemap.xml|robots.txt|manifest.webmanifest|.*\\.[\\w]+$).*)"],
};
