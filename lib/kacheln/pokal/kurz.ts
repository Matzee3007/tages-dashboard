import { fussballKurz, type FussballKurz } from "@/lib/kacheln/fussball/kurz";
import type { PokalDaten } from "@/lib/kacheln/pokal/typen";

// Das Wichtigste eines Pokals für „Heute“ (ADR 0014). Live zählt nur Mein Team: Im FA Cup laufen am Samstag viele Partien
// gleichzeitig, sie würden „Jetzt live“ füllen (Plan Pokale).
export function pokalKurz(daten: PokalDaten): FussballKurz {
  const kurz = fussballKurz({
    ...daten,
    art: "fussball",
    tabelle: null,
    zonen: [],
  });
  return {
    ...kurz,
    live: kurz.live.filter(({ heim, gast }) =>
      [heim.id, gast.id].some((id) => daten.meinTeam.includes(id)),
    ),
  };
}
