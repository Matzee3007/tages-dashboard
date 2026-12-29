import type { PokalRunde } from "@/lib/einstellungen";
import type { Partie } from "@/lib/kacheln/fussball/typen";

// gespielt: die ausgelosten Partien, auch künftige. Leer, solange die Runde nicht ausgelost ist.
export type RundeStand = PokalRunde & { gespielt: Partie[] };

// titel, tage und partien gehören zur aktuellen Runde, runden trägt alle für den Turnierbaum.
export type PokalDaten = {
  art: "pokal";
  titel: string;
  tage: string[];
  partien: Partie[];
  runden: RundeStand[];
  stricheAb: string;
  meinTeam: string[];
};
