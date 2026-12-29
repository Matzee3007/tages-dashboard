import type { PokalEinstellung } from "@/lib/einstellungen";
import { leseTag } from "@/lib/kacheln/fussball/espn";
import { saison } from "@/lib/kacheln/fussball/quellen";
import { spieltagTag } from "@/lib/kacheln/fussball/spieltag";
import type { RundeStand } from "@/lib/kacheln/pokal/typen";
import { folgetag, heute } from "@/lib/zeit";

// Runden eines Pokals aus den Antworten von ESPN (ADR 0018).

type EspnEreignis = { id?: string; season?: { year?: number; slug?: string } };

export function saisonVon(jetzt: Date): number {
  return saison(heute(jetzt));
}

// Steht eine Partie in mehreren Antworten, gilt die erste: So ersetzt ein frischer Tag den gespeicherten Stand.
// Ein Kalenderjahr enthält zwei Saisons, deshalb zählt nur season.year.
export function leseRunden(
  antworten: unknown[],
  saison: number,
  einstellung: PokalEinstellung,
  jetzt: Date,
): RundeStand[] {
  const ereignisse = new Map<string | undefined, EspnEreignis>();
  for (const antwort of antworten) {
    const events = (antwort as { events?: EspnEreignis[] })?.events;
    if (!Array.isArray(events)) throw new Error("Unerwartete Antwort von ESPN");
    for (const ereignis of events) {
      if (ereignis.season?.year !== saison) continue;
      if (!ereignisse.has(ereignis.id)) ereignisse.set(ereignis.id, ereignis);
    }
  }
  const alle = [...ereignisse.values()];
  return einstellung.runden.map((runde) => ({
    ...runde,
    gespielt: leseTag(
      { events: alle.filter(({ season }) => season?.slug === runde.slug) },
      jetzt,
      einstellung.teams,
      // Im Pokal spielen viele unterklassige Teams, dort genügt der Name von ESPN.
      false,
    ),
  }));
}

// Die Tage einer Runde nach deutscher Zeit, aufsteigend.
export function tageVon(runde: RundeStand): string[] {
  return [...new Set(runde.gespielt.map(spieltagTag))].sort();
}

// Eine Runde bleibt bis Mitternacht des Tages nach ihrer letzten Partie, auch über Lücken (Viertelfinale im DFB-Pokal).
// Ist die nächste noch nicht ausgelost, bleibt die letzte stehen. Vor der ersten Auslosung ist es die erste.
export function waehleRunde(runden: RundeStand[], jetzt: Date): RundeStand {
  const ausgelost = runden.filter((runde) => runde.gespielt.length > 0);
  return (
    ausgelost.find(
      (runde) => heute(jetzt) <= folgetag(tageVon(runde).at(-1)!),
    ) ??
    ausgelost.at(-1) ??
    runden[0]
  );
}
