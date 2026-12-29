import type { PokalEinstellung } from "@/lib/einstellungen";
import { leseTag } from "@/lib/kacheln/fussball/espn";
import { saison } from "@/lib/kacheln/fussball/quellen";
import { spieltagTag } from "@/lib/kacheln/fussball/spieltag";
import type { Partie } from "@/lib/kacheln/fussball/typen";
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

// Ab dieser Zahl von Partien passt der Baum mit Namen: das Achtelfinale, im FA Cup die 5. Runde.
const NAMEN_AB = 8;

// null: Platz noch nicht ausgelost. verbunden: Je zwei Plätze der Spalte davor führen zu einem Platz dieser Spalte.
export type BaumSpalte = {
  name: string;
  plaetze: (Partie | null)[];
  verbunden: boolean;
};

function rundenMitNamen(runden: RundeStand[]): RundeStand[] {
  return runden.slice(runden.findIndex(({ partien }) => partien === NAMEN_AB));
}

export function hatBaum(runden: RundeStand[]): boolean {
  return rundenMitNamen(runden)[0].gespielt.length > 0;
}

export function nachAnstoss(partien: Partie[]): Partie[] {
  return [...partien].sort(
    (a, b) => Date.parse(a.anstoss) - Date.parse(b.anstoss),
  );
}

const spielt = (partie: Partie, id: string) =>
  partie.heim.id === id || partie.gast.id === id;

// Jede Runde wird neu ausgelost, die Reihenfolge ergibt sich also erst rückwärts: von der letzten ausgelosten Runde aus
// stehen die beiden Partien, aus denen die Teams kommen, nebeneinander.
export function baumSpalten(runden: RundeStand[]): BaumSpalte[] {
  const spalten: BaumSpalte[] = [];
  for (const { name, partien, gespielt } of rundenMitNamen(runden).reverse()) {
    const danach = spalten[0];
    const herkunft = (danach?.plaetze ?? []).flatMap((ziel) =>
      ziel
        ? [ziel.heim.id, ziel.gast.id].map((id) =>
            gespielt.find((partie) => spielt(partie, id)),
          )
        : [],
    );
    const plaetze: (Partie | null)[] = [
      ...new Set([
        ...herkunft.filter((partie) => partie !== undefined),
        ...nachAnstoss(gespielt),
      ]),
    ];
    while (plaetze.length < partien) plaetze.push(null);
    if (danach) {
      danach.verbunden =
        herkunft.length === partien && !herkunft.includes(undefined);
    }
    spalten.unshift({ name, plaetze, verbunden: false });
  }
  return spalten;
}
