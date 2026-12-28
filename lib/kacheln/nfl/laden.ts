import type { NflEinstellung } from "@/lib/einstellungen";
import {
  holeJson,
  NORMAL_SEKUNDEN,
  TAG_SEKUNDEN,
  type Speicher,
} from "@/lib/kacheln/fussball/abruf";
import {
  sortierePartien,
  spieltagTag,
  tabellenAusschnitt,
} from "@/lib/kacheln/fussball/spieltag";
import type { Partie } from "@/lib/kacheln/fussball/typen";
import {
  leseScoringPlays,
  leseTabellen,
  leseWoche,
  leseWochen,
  NFL_ADRESSEN,
  type Woche,
} from "@/lib/kacheln/nfl/espn";
import type { NflDaten } from "@/lib/kacheln/nfl/typen";
import { vorwoche, waehleWoche } from "@/lib/kacheln/nfl/woche";
import { heute } from "@/lib/zeit";

// Bis zu vier Abrufe laufen nacheinander (Kalender, Woche, Woche frisch, Plays). Mit je 2 Sekunden bleiben sie unter dem
// Limit der Kachel von 8 Sekunden (Review von PR #98). Scheitern Plays oder Tabelle, fehlt nur dieser Teil.
const NFL_ZEITLIMIT_MS = 2000;

const hole = (url: string, speicher: Speicher, jetzt: Date) =>
  holeJson(url, speicher, jetzt, {}, NFL_ZEITLIMIT_MS);

type WochenStand = ReturnType<typeof leseWoche>;

const laeuftEine = (partien: Partie[]) =>
  partien.some((partie) => partie.status === "laeuft");

// Offene Partien zählen mit: Ihr Tag steht fest, auch wenn Teams und Uhrzeit fehlen.
const tageVon = ({ partien, offen }: WochenStand) =>
  [
    ...new Set([
      ...partien.map(spieltagTag),
      ...offen.map((datum) => heute(new Date(datum))),
    ]),
  ].sort();

// Wie beim Fußball: erst aus dem Speicher, läuft eine Partie, frisch nachholen.
async function ladeWoche(
  woche: Woche,
  etikett: string,
  jetzt: Date,
): Promise<WochenStand> {
  const url = NFL_ADRESSEN.woche(woche);
  const stand = leseWoche(
    await hole(url, { sekunden: NORMAL_SEKUNDEN, etikett }, jetzt),
    jetzt,
  );
  if (!laeuftEine(stand.partien)) return stand;
  return leseWoche(await hole(url, "frisch", jetzt), jetzt);
}

// Die Woche nach der Regel aller Wettbewerbe. Die Vorwoche wird nur geladen, wenn heute vor dem ersten Spiel liegt.
async function ladeGewaehlteWoche(
  einstellung: NflEinstellung,
  jetzt: Date,
): Promise<{ woche: Woche; stand: WochenStand }> {
  const wochen = leseWochen(
    await hole(
      NFL_ADRESSEN.kalender,
      { sekunden: TAG_SEKUNDEN, etikett: einstellung.id },
      jetzt,
    ),
  );
  const geladen = new Map<Woche, WochenStand>();
  const imKalender = waehleWoche(wochen, () => undefined, jetzt);
  geladen.set(imKalender, await ladeWoche(imKalender, einstellung.id, jetzt));
  const ersterTag = tageVon(geladen.get(imKalender)!)[0];
  const vorige = vorwoche(wochen, imKalender);
  if (vorige && ersterTag !== undefined && heute(jetzt) < ersterTag) {
    geladen.set(vorige, await ladeWoche(vorige, einstellung.id, jetzt));
  }
  const woche = waehleWoche(
    wochen,
    (woche) => {
      const stand = geladen.get(woche);
      return stand && tageVon(stand);
    },
    jetzt,
  );
  return { woche, stand: geladen.get(woche)! };
}

// Scoring-Plays nur bei laufenden Partien und bei Mein Team (Entscheidung vom 2026-11-25). Ein Fehler trifft nur diese Partie.
async function mitPlays(
  partie: Partie,
  einstellung: NflEinstellung,
  jetzt: Date,
): Promise<Partie> {
  const { meinTeam } = einstellung;
  const mein =
    meinTeam.includes(partie.heim.id) || meinTeam.includes(partie.gast.id);
  const angepfiffen = partie.status === "laeuft" || partie.status === "vorbei";
  if (!angepfiffen || (partie.status !== "laeuft" && !mein)) return partie;
  const speicher: Speicher =
    partie.status === "laeuft"
      ? "frisch"
      : { sekunden: TAG_SEKUNDEN, etikett: einstellung.id };
  try {
    const json = await hole(NFL_ADRESSEN.plays(partie.id), speicher, jetzt);
    return {
      ...partie,
      tore: leseScoringPlays(json, partie.heim.id, partie.gast.id),
    };
  } catch (fehler) {
    console.error(`Scoring-Plays ${partie.id} fehlen:`, fehler);
    return partie;
  }
}

async function ladeTabellen(
  einstellung: NflEinstellung,
  frisch: boolean,
  jetzt: Date,
): Promise<Pick<NflDaten, "division" | "conference">> {
  try {
    const { division, conference } = leseTabellen(
      await hole(
        NFL_ADRESSEN.tabelle,
        frisch
          ? "frisch"
          : { sekunden: NORMAL_SEKUNDEN, etikett: einstellung.id },
        jetzt,
      ),
      einstellung.division,
      einstellung.conference,
    );
    return {
      division,
      conference: tabellenAusschnitt(conference, einstellung.meinTeam),
    };
  } catch (fehler) {
    console.error("Tabelle der NFL fehlt:", fehler);
    return { division: null, conference: null };
  }
}

export async function ladeNfl(
  einstellung: NflEinstellung,
  jetzt: Date,
): Promise<NflDaten> {
  const { woche, stand } = await ladeGewaehlteWoche(einstellung, jetzt);
  const [partien, tabellen] = await Promise.all([
    Promise.all(
      stand.partien.map((partie) => mitPlays(partie, einstellung, jetzt)),
    ),
    ladeTabellen(einstellung, laeuftEine(stand.partien), jetzt),
  ]);
  return {
    art: "nfl",
    titel: woche.titel,
    ...(woche.art === 3 && { playoffs: true as const }),
    tage: tageVon(stand),
    partien: sortierePartien(partien, einstellung.meinTeam),
    spielfrei: stand.spielfrei,
    offen: stand.offen.length,
    divisionName: einstellung.division,
    ...tabellen,
    meinTeam: einstellung.meinTeam,
    zonen: einstellung.zonen,
  };
}
