import type { SupabaseClient } from "@supabase/supabase-js";
import { ABSENDER, type KiNewsEinstellung } from "@/lib/einstellungen";
import { leseGelesen } from "@/lib/kacheln/ki-news/gelesen-speicher";
import { ladeKiNews, type AbsenderStand } from "@/lib/kacheln/ki-news/laden";
import type { KachelDaten, KiNewsDaten } from "@/lib/kacheln/typen";
import { erstelleLeseClient } from "@/lib/supabase/server";
import { mitZeitlimit } from "@/lib/zeitlimit";
import { leseZusammenfassungen } from "@/lib/zusammenfassen/speicher";

// Die Kachel hat insgesamt 8 Sekunden, die Feeds davon bis zu 5. Supabase bekommt höchstens 2, damit Luft bleibt.
const LESE_ZEITLIMIT_MS = 2000;

// Scheitert eine Tabelle, zeigt die Kachel die Meldungen ohne deren Angaben.
async function liesOderNull<T>(
  lies: (client: SupabaseClient) => Promise<T>,
  name: string,
): Promise<T | null> {
  try {
    return await mitZeitlimit(
      erstelleLeseClient().then(lies),
      LESE_ZEITLIMIT_MS,
    );
  } catch (fehler) {
    console.error(`${name} ließen sich nicht lesen:`, fehler);
    return null;
  }
}

// Die Zusammenfassungen erzeugt der Mac (ADR 0010), Gelesenes merkt sich das Dashboard (ADR 0017).
async function mitSupabase(staende: AbsenderStand[]): Promise<KiNewsDaten> {
  const links = staende.flatMap((stand) =>
    stand.meldungen.map((meldung) => meldung.link),
  );
  const [texte, gelesen] = await Promise.all([
    liesOderNull(
      (client) => leseZusammenfassungen(client, links),
      "Zusammenfassungen",
    ),
    liesOderNull((client) => leseGelesen(client, links), "Gelesene Meldungen"),
  ]);
  const absender = staende.map((stand) => ({
    ...stand,
    meldungen: stand.meldungen.map((meldung) => {
      const zusammenfassung = texte?.get(meldung.link);
      return {
        ...meldung,
        ...(zusammenfassung && { zusammenfassung }),
        ...(gelesen?.has(meldung.link) && { gelesen: true as const }),
      };
    }),
  }));
  return {
    art: "ki-news",
    absender,
    ...(!gelesen && { gelesenUnbekannt: true as const }),
  };
}

// Eigene Datei, damit Tests ladeKiNews durch eine Attrappe ersetzen können.
export async function ladeKiNewsKachel(
  einstellung: KiNewsEinstellung,
  jetzt: Date,
): Promise<{ daten: KachelDaten }> {
  const staende = await ladeKiNews(ABSENDER, jetzt, einstellung.id);
  return { daten: await mitSupabase(staende) };
}
