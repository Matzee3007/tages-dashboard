import type { KachelAnzeige } from "@/lib/kacheln/typen";

// Link → gelesen: Klicks, die der Server noch nicht bestätigt hat. Sie gehen seinem Stand vor (ADR 0017).
export type Klicks = Record<string, boolean>;

export type Markiere = (link: string, gelesen: boolean) => void;

export function mitKlicks(
  kacheln: KachelAnzeige[],
  klicks: Klicks,
): KachelAnzeige[] {
  return kacheln.map((kachel) => {
    if (kachel.daten?.art !== "ki-news") return kachel;
    const absender = kachel.daten.absender.map((stand) => ({
      ...stand,
      meldungen: stand.meldungen.map(({ gelesen, ...meldung }) => ({
        ...meldung,
        ...((klicks[meldung.link] ?? gelesen) && { gelesen: true as const }),
      })),
    }));
    return { ...kachel, daten: { ...kachel.daten, absender } };
  });
}

// Ein Klick bleibt, bis der Server denselben Stand liefert: Eine Abfrage von vor dem Klick kennt ihn noch nicht.
export function offeneKlicks(kacheln: KachelAnzeige[], klicks: Klicks): Klicks {
  const server = new Map<string, boolean>();
  for (const { daten } of kacheln) {
    if (daten?.art !== "ki-news") continue;
    for (const { meldungen } of daten.absender) {
      for (const { link, gelesen } of meldungen) {
        server.set(link, gelesen ?? false);
      }
    }
  }
  return Object.fromEntries(
    Object.entries(klicks).filter(
      ([link, gelesen]) => server.get(link) !== gelesen,
    ),
  );
}
