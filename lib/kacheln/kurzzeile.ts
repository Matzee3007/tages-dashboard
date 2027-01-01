import type { Formel1Daten } from "@/lib/kacheln/formel-1/typen";
import type { Partie } from "@/lib/kacheln/fussball/typen";
import type { KachelAnzeige } from "@/lib/kacheln/typen";
import { heute, tageText, uhrzeit } from "@/lib/zeit";

// Eine Zeile je Wettbewerb in der Liste des Reiters Sport (ADR 0015, Glossar: Kurzzeile).
export type Kurzzeile = { text: string; live: boolean };

const tagUndZeit = ({ anstoss, zeitOffen }: Partie) =>
  [
    tageText([heute(new Date(anstoss))]),
    ...(zeitOffen ? [] : [uhrzeit(anstoss)]),
  ].join(", ");

const stand = (partie: Partie) =>
  `${partie.heim.name} ${partie.heim.tore ?? 0}:${partie.gast.tore ?? 0} ${partie.gast.name}`;

const nachAnstoss = (partien: Partie[]) =>
  [...partien].sort((a, b) => Date.parse(a.anstoss) - Date.parse(b.anstoss));

const mitMeinTeam = (partie: Partie, meinTeam: string[]) =>
  meinTeam.includes(partie.heim.id) || meinTeam.includes(partie.gast.id);

function naechsteVonMeinTeam(
  partien: Partie[],
  meinTeam: string[],
): Partie | undefined {
  return nachAnstoss(partien).find(
    (partie) => partie.status === "vorher" && mitMeinTeam(partie, meinTeam),
  );
}

function partienZeile(partien: Partie[], meinTeam: string[]): Kurzzeile | null {
  // Laufen mehrere, die von Mein Team (Review von PR #103).
  const laufend = partien.filter((partie) => partie.status === "laeuft");
  const live =
    laufend.find((partie) => mitMeinTeam(partie, meinTeam)) ?? laufend[0];
  if (live) {
    return {
      text: [stand(live), live.minute].filter(Boolean).join(" · "),
      live: true,
    };
  }
  const naechste =
    naechsteVonMeinTeam(partien, meinTeam) ??
    nachAnstoss(partien).find((partie) => partie.status === "vorher");
  if (naechste) {
    return {
      text: `${naechste.heim.name} – ${naechste.gast.name} · ${tagUndZeit(naechste)}`,
      live: false,
    };
  }
  const letzte = nachAnstoss(partien).findLast(
    (partie) => partie.status === "vorbei",
  );
  if (!letzte) return null;
  return {
    text: [stand(letzte), letzte.zusatz].filter(Boolean).join(" · "),
    live: false,
  };
}

function formel1Zeile(daten: Formel1Daten): Kurzzeile {
  if (daten.winterpause) return { text: "Winterpause", live: false };
  const { ort, sessions } = daten.rennen;
  const laufend = sessions.find((session) => session.status === "laeuft");
  if (laufend) return { text: `${ort} · ${laufend.name} läuft`, live: true };
  const naechste = sessions.find((session) => session.status === "vorher");
  if (!naechste) return { text: `${ort} · vorbei`, live: false };
  const wochentag = tageText([heute(new Date(naechste.start))]).split(" ")[0];
  const zeit = naechste.ohneZeit ? "" : ` ${uhrzeit(naechste.start)}`;
  return { text: `${ort} · ${naechste.name} ${wochentag}${zeit}`, live: false };
}

export function kurzzeile(kachel: KachelAnzeige): Kurzzeile | null {
  const { daten } = kachel;
  // Auch mit alten Daten: Der letzte Abruf schlug fehl, eine alte Live-Zeile wäre falsch (Review von PR #103).
  if (!daten || kachel.fehler) {
    return { text: "gerade nicht erreichbar", live: false };
  }
  switch (daten.art) {
    case "fussball":
    case "pokal":
      return partienZeile(daten.partien, daten.meinTeam);
    case "nfl":
      return (
        partienZeile(daten.partien, daten.meinTeam) ??
        // Playoffs, noch ohne feste Teams: Runde und Tage, damit die Zeile nicht fehlt (ADR 0015).
        (daten.offen > 0
          ? { text: `${daten.titel} · ${tageText(daten.tage)}`, live: false }
          : null)
      );
    case "formel-1":
      return formel1Zeile(daten);
    default:
      return null;
  }
}

// Beim Öffnen des Reiters Sport: der erste Wettbewerb mit Live, sonst der mit der nächsten Partie von Mein Team, sonst der erste.
export function startWettbewerb(kacheln: KachelAnzeige[], jetzt: Date): string {
  const live = kacheln.find((kachel) => kurzzeile(kachel)?.live);
  if (live) return live.id;
  let beste: { id: string; zeit: number } | null = null;
  for (const kachel of kacheln) {
    const { daten } = kachel;
    if (kachel.fehler) continue;
    if (
      daten?.art !== "fussball" &&
      daten?.art !== "pokal" &&
      daten?.art !== "nfl"
    )
      continue;
    const naechste = naechsteVonMeinTeam(daten.partien, daten.meinTeam);
    const zeit = naechste ? Date.parse(naechste.anstoss) : NaN;
    if (zeit >= jetzt.getTime() && (!beste || zeit < beste.zeit)) {
      beste = { id: kachel.id, zeit };
    }
  }
  return beste?.id ?? kacheln[0]?.id ?? "";
}
