import type { FussballEinstellung } from "@/lib/einstellungen";
import {
  holeJson,
  NORMAL_SEKUNDEN,
  TAG_SEKUNDEN,
} from "@/lib/kacheln/fussball/abruf";
import { espnAdresse, leseTabelle } from "@/lib/kacheln/fussball/espn";
import {
  leseFdSpielplan,
  leseFdTabelle,
} from "@/lib/kacheln/fussball/football-data";
import { leseSpielplan } from "@/lib/kacheln/fussball/spielplan";
import type { TabellenZeile } from "@/lib/kacheln/fussball/typen";

// Die beiden Nahtstellen einer Liga: Spielplan (Nummer des Spieltags) und Tabelle, je nach Quelle aus der Einstellung.

const FOOTBALL_DATA = "https://api.football-data.org/v4/competitions";

// Saison 2026/27 heißt bei OpenLigaDB und ESPN 2026. Sie beginnt im Juli.
export function saison(tag: string): number {
  const [jahr, monat] = tag.split("-").map(Number);
  return monat >= 7 ? jahr : jahr - 1;
}

// Der Schlüssel bleibt auf dem Server (ADR 0011). Fehlt er, gibt es keinen Abruf.
function fdHeader(): Record<string, string> {
  const schluessel = process.env.FOOTBALL_DATA_API_KEY;
  if (!schluessel) throw new Error("FOOTBALL_DATA_API_KEY fehlt");
  return { "X-Auth-Token": schluessel };
}

// Ohne Etikett: Der Spielplan ändert sich selten, ↻ soll ihn nicht jedes Mal neu laden.
// Ohne Spielplan fehlt nur die Nummer des Spieltags, die Kachel läuft weiter.
// kalender: alle Tage mit Spielen von ESPN, der erste bestimmt die Saison bei OpenLigaDB. football-data.org braucht ihn
// nicht, die Adresse nennt keine Saison.
export async function ladeSpielplan(
  einstellung: FussballEinstellung,
  kalender: string[],
  jetzt: Date,
): Promise<Map<string, number> | null> {
  const quelle = einstellung.spielplan;
  if (quelle.art === "openligadb" && kalender.length === 0) return null;
  const speicher = { sekunden: TAG_SEKUNDEN };
  try {
    if (quelle.art === "openligadb") {
      const url = `https://api.openligadb.de/getmatchdata/${quelle.liga}/${saison(kalender[0])}`;
      return leseSpielplan(await holeJson(url, speicher, jetzt));
    }
    const url = `${FOOTBALL_DATA}/${quelle.wettbewerb}/matches`;
    return leseFdSpielplan(await holeJson(url, speicher, jetzt, fdHeader()));
  } catch (fehler) {
    const name =
      quelle.art === "openligadb" ? "OpenLigaDB" : "football-data.org";
    console.error(`Spielplan von ${name} ließ sich nicht laden:`, fehler);
    return null;
  }
}

// TypeScript grenzt den Typ nicht über tabelle.art ein, der Guard sagt ihm, dass dann auch teams FdTeam[] ist.
function hatFdTabelle(
  einstellung: FussballEinstellung,
): einstellung is Extract<
  FussballEinstellung,
  { tabelle: { art: "football-data" } }
> {
  return einstellung.tabelle.art === "football-data";
}

// ESPN: frisch auf Wunsch, ein Fehler lässt die Kachel scheitern (wie bisher).
// football-data.org: frisch zählt nicht (10 Abrufe pro Minute), bei einem Fehler null, die Partien laufen weiter.
export async function ladeTabelle(
  einstellung: FussballEinstellung,
  frisch: boolean,
  jetzt: Date,
): Promise<TabellenZeile[] | null> {
  const speicher = { sekunden: NORMAL_SEKUNDEN, etikett: einstellung.id };
  if (!hatFdTabelle(einstellung)) {
    const url = espnAdresse("standings", einstellung.espn);
    return leseTabelle(
      await holeJson(url, frisch ? "frisch" : speicher, jetzt),
      einstellung.teams,
    );
  }
  try {
    const url = `${FOOTBALL_DATA}/${einstellung.tabelle.wettbewerb}/standings`;
    return leseFdTabelle(
      await holeJson(url, speicher, jetzt, fdHeader()),
      einstellung.teams,
    );
  } catch (fehler) {
    console.error(
      "Tabelle von football-data.org ließ sich nicht laden:",
      fehler,
    );
    return null;
  }
}
