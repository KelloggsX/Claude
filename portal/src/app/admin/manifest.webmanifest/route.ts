import { siteName } from "@/lib/site";

// Pozwala dodać panel do ekranu głównego telefonu jak aplikację
export function GET() {
  return Response.json({
    name: `${siteName} — panel`,
    short_name: siteName,
    start_url: "/admin",
    scope: "/admin",
    display: "standalone",
    background_color: "#0a1a33",
    theme_color: "#0a1a33",
    icons: [{ src: "/favicon.ico", sizes: "48x48", type: "image/x-icon" }],
  });
}
