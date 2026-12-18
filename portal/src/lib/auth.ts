import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

/*
 * Najprostsze logowanie dla jednego administratora (faza 1).
 * Hasło i sekret są w zmiennych środowiskowych ADMIN_PASSWORD i AUTH_SECRET.
 * Sesja to podpisane ciasteczko "data ważności.podpis", ważne 30 dni.
 */

export const SESSION_COOKIE = "admin_session";
const SESSION_DAYS = 30;

function secret() {
  const value = process.env.AUTH_SECRET;
  if (!value || value.length < 32) throw new Error("AUTH_SECRET musi mieć co najmniej 32 znaki");
  return value;
}

function sign(payload: string) {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

export function checkPassword(input: string) {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return false;
  // Porównanie skrótów, żeby długość hasła nie wyciekała
  return safeEqual(sign(`pw:${input}`), sign(`pw:${expected}`));
}

export function createSessionValue() {
  const expires = Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000;
  return { value: `${expires}.${sign(String(expires))}`, expires: new Date(expires) };
}

export function isValidSession(value: string | undefined) {
  if (!value) return false;
  const [expires, signature] = value.split(".");
  if (!expires || !signature) return false;
  if (!safeEqual(signature, sign(expires))) return false;
  return Number(expires) > Date.now();
}

export async function isAdmin() {
  const value = (await cookies()).get(SESSION_COOKIE)?.value;
  await io(); // sprawdzenie daty ważności sesji musi dziać się przy każdym żądaniu
  return isValidSession(value);
}

/** Wywołuj na początku każdej strony i akcji panelu. */
export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/login");
}
