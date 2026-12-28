import { istWebLink } from "@/lib/kacheln/ki-news/feed";
import { setzeGelesen } from "@/lib/kacheln/ki-news/gelesen-speicher";
import { erstelleLeseClient } from "@/lib/supabase/server";
import { mitZeitlimit } from "@/lib/zeitlimit";

const SCHREIB_ZEITLIMIT_MS = 5000;
const LINK_HOECHSTLAENGE = 2048;

// Merkt sich eine Meldung als gelesen oder ungelesen (ADR 0017). Den Login prüft proxy.ts, die Tabelle zusätzlich per RLS.
export async function PUT(request: Request): Promise<Response> {
  const eingabe = await request.json().catch(() => null);
  const link: unknown = eingabe?.link;
  const gelesen: unknown = eingabe?.gelesen;
  if (
    typeof link !== "string" ||
    link.length > LINK_HOECHSTLAENGE ||
    !istWebLink(link) ||
    typeof gelesen !== "boolean"
  ) {
    return new Response(null, { status: 400 });
  }
  try {
    await mitZeitlimit(
      // Der Lese-Client schreibt nur keine Cookies, in die Tabelle darf er schreiben.
      erstelleLeseClient().then((client) =>
        setzeGelesen(client, link, gelesen),
      ),
      SCHREIB_ZEITLIMIT_MS,
    );
  } catch (fehler) {
    console.error("Gelesen ließ sich nicht speichern:", fehler);
    return new Response(null, { status: 503 });
  }
  return new Response(null, { status: 204 });
}
