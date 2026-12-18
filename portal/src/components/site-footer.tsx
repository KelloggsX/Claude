import { getDictionary } from "@/lib/dictionaries";
import { siteName } from "@/lib/site";

export async function SiteFooter() {
  const dict = await getDictionary();
  return (
    <footer className="mt-16 bg-navy-950 text-navy-200">
      <div className="mx-auto max-w-6xl px-4 py-10 text-sm">
        <p className="max-w-xl">{dict.footer.about}</p>
        <p className="mt-6 text-navy-300">
          © {siteName}. {dict.footer.rights}
        </p>
      </div>
    </footer>
  );
}
