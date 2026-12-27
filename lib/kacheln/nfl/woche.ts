import type { Woche } from "@/lib/kacheln/nfl/espn";
import { folgetag, heute } from "@/lib/zeit";

export function vorwoche(wochen: Woche[], woche: Woche): Woche | undefined {
  return wochen[wochen.indexOf(woche) - 1];
}

// Die Woche nach der Regel aller Wettbewerbe (Projektvision, Entscheidungen vom 2026-11-08): Sie bleibt bis Mitternacht
// (deutsche Zeit) des Tages nach ihrem letzten Spiel, höchstens bis die nächste beginnt. Der Kalender von ESPN wechselt
// schon am Mittwoch früh, deshalb kann die Vorwoche noch gelten. Nach Woche 18 folgen in der Liste die Runden der Playoffs.
// tageJeWoche: deutsche Spieltage einer schon geladenen Woche, sonst undefined. Ohne sie gilt die Woche des Kalenders.
export function waehleWoche(
  wochen: Woche[],
  tageJeWoche: (woche: Woche) => string[] | undefined,
  jetzt: Date,
): Woche {
  const zeit = jetzt.getTime();
  const imKalender =
    wochen.find(
      ({ start, ende }) =>
        Date.parse(start) <= zeit && zeit <= Date.parse(ende),
    ) ?? (zeit < Date.parse(wochen[0].start) ? wochen[0] : wochen.at(-1)!);

  const tag = heute(jetzt);
  const vorige = vorwoche(wochen, imKalender);
  const ersterTag = tageJeWoche(imKalender)?.[0];
  const letzterTagVorher = vorige && tageJeWoche(vorige)?.at(-1);
  if (
    vorige !== undefined &&
    ersterTag !== undefined &&
    letzterTagVorher !== undefined &&
    tag < ersterTag &&
    tag <= folgetag(letzterTagVorher)
  ) {
    return vorige;
  }
  return imKalender;
}
