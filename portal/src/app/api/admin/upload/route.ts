import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { cookies } from "next/headers";
import { isValidSession, SESSION_COOKIE } from "@/lib/auth";
import { uploadDir } from "@/lib/uploads";

const MAX_BYTES = 15 * 1024 * 1024;
const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

/** Przyjmuje jedno zdjęcie (pole "file") i zwraca jego adres, np. /media/ab12....jpg */
export async function POST(request: Request) {
  if (!isValidSession((await cookies()).get(SESSION_COOKIE)?.value)) {
    return Response.json({ error: "Brak logowania" }, { status: 401 });
  }
  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return Response.json({ error: "Brak pliku" }, { status: 400 });
  const ext = TYPES[file.type];
  if (!ext) return Response.json({ error: "Dozwolone: JPG, PNG, WEBP" }, { status: 400 });
  if (file.size > MAX_BYTES) return Response.json({ error: "Plik za duży (max 15 MB)" }, { status: 400 });

  const name = `${randomBytes(12).toString("hex")}.${ext}`;
  await mkdir(uploadDir, { recursive: true });
  await writeFile(path.join(/*turbopackIgnore: true*/ uploadDir, name), Buffer.from(await file.arrayBuffer()));
  return Response.json({ src: `/media/${name}` });
}
