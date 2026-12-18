import "server-only";
import path from "node:path";

/** Katalog na zdjęcia ogłoszeń. Na serwerze to trwały wolumen Dockera. */
export const uploadDir = path.resolve(/*turbopackIgnore: true*/ process.env.UPLOAD_DIR ?? "uploads");

/** Dozwolone nazwy plików: losowe id + rozszerzenie, bez ukośników i kropek w środku */
export function safeFileName(name: string) {
  return /^[a-z0-9]{16,40}\.(jpg|jpeg|png|webp)$/.test(name) ? name : null;
}
