import type { DashboardAntwort, KachelAnzeige } from "@/lib/kacheln/typen";

// Klick auf eine Meldung, der dem Stand des Servers vorgeht (ADR 0017).
// gespeichert: was zuletzt sicher gespeichert wurde, dorthin geht es nach einem Fehler zurück.
// seit: Nummer des Speicherns, null solange noch gespeichert wird. Jede spätere Abfrage kennt den Klick.
export type Klick = {
  gelesen: boolean;
  gespeichert?: boolean;
  seit: number | null;
};
export type Klicks = Record<string, Klick>;

export type Markiere = (link: string, gelesen: boolean) => void;

// Setzt gelesen je Link neu, undefined lässt die Meldung, wie sie ist.
function setzeJeLink(
  kachel: KachelAnzeige,
  gelesenVon: (link: string) => boolean | undefined,
): KachelAnzeige {
  if (kachel.daten?.art !== "ki-news") return kachel;
  const absender = kachel.daten.absender.map((stand) => ({
    ...stand,
    meldungen: stand.meldungen.map(({ gelesen, ...meldung }) => ({
      ...meldung,
      ...((gelesenVon(meldung.link) ?? gelesen) && { gelesen: true as const }),
    })),
  }));
  return { ...kachel, daten: { ...kachel.daten, absender } };
}

export function mitKlicks(
  kacheln: KachelAnzeige[],
  klicks: Klicks,
): KachelAnzeige[] {
  return kacheln.map((kachel) =>
    setzeJeLink(kachel, (link) => klicks[link]?.gelesen),
  );
}

// Konnte der Server Gelesenes nicht lesen, bleibt der letzte bekannte Stand, sonst würde alles wieder „Neu“.
export function behalteGelesen(
  bisher: KachelAnzeige[],
  neu: KachelAnzeige[],
): KachelAnzeige[] {
  const bekannt = new Set(
    bisher.flatMap(({ daten }) =>
      daten?.art === "ki-news"
        ? daten.absender.flatMap(({ meldungen }) =>
            meldungen.filter((m) => m.gelesen).map((m) => m.link),
          )
        : [],
    ),
  );
  return neu.map((kachel) =>
    kachel.daten?.art === "ki-news" && kachel.daten.gelesenUnbekannt
      ? setzeJeLink(kachel, (link) => bekannt.has(link) || undefined)
      : kachel,
  );
}

export function kenntGelesen(antwort: DashboardAntwort): boolean {
  return antwort.kacheln.some(
    (kachel) =>
      kachel.status === "ok" &&
      kachel.daten.art === "ki-news" &&
      !kachel.daten.gelesenUnbekannt,
  );
}
