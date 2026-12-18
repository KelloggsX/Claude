import { readFile } from "node:fs/promises";
import path from "node:path";
import { safeFileName, uploadDir } from "@/lib/uploads";

const MIME: Record<string, string> = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp" };

/** Serwuje zdjęcia ogłoszeń z katalogu UPLOAD_DIR. Nazwy plików są losowe i niezmienne. */
export async function GET(_request: Request, { params }: RouteContext<"/media/[file]">) {
  const name = safeFileName((await params).file);
  if (!name) return new Response("Not found", { status: 404 });
  try {
    const data = await readFile(path.join(/*turbopackIgnore: true*/ uploadDir, name));
    return new Response(data, {
      headers: {
        "Content-Type": MIME[name.split(".").pop()!],
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
