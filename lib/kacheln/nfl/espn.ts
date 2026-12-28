import type { Partie, TeamStand, Tor } from "@/lib/kacheln/fussball/typen";
import type { NflZeile } from "@/lib/kacheln/nfl/typen";

// Liest die inoffizielle Schnittstelle von ESPN für die NFL (ADR 0009). Felder laut Antworten vom 2026-11-24.

const NFL = "https://site.api.espn.com/apis/site/v2/sports/football/nfl";

export const NFL_ADRESSEN = {
  kalender: `${NFL}/scoreboard`,
  woche: ({ nummer, art }: Pick<Woche, "nummer" | "art">) =>
    `${NFL}/scoreboard?week=${nummer}&seasontype=${art}`,
  tabelle:
    "https://site.api.espn.com/apis/v2/sports/football/nfl/standings?level=3",
  plays: (id: string) => `${NFL}/summary?event=${id}`,
};

const ABGESAGT = new Set(["STATUS_POSTPONED", "STATUS_CANCELED"]);

function falscheForm(): never {
  throw new Error("Unerwartete Antwort von ESPN");
}

// Eine Woche der Regular Season (art 2) oder eine Runde der Playoffs (art 3). art ist der seasontype von ESPN.
export type Woche = {
  nummer: number;
  art: 2 | 3;
  titel: string;
  start: string;
  ende: string;
};

type EspnTeam = {
  id?: string;
  shortDisplayName?: string;
  logo?: string;
  logos?: { href?: string }[];
};

type EspnWoche = {
  label?: string;
  value?: string;
  startDate?: string;
  endDate?: string;
};

// Die Wochen der Regular Season aus dem Kalender, danach die Runden der Playoffs mit ihrem Namen von ESPN.
export function leseWochen(json: unknown): Woche[] {
  const kalender = (
    json as {
      leagues?: {
        calendar?: {
          label?: string;
          entries?: EspnWoche[];
        }[];
      }[];
    }
  )?.leagues?.[0]?.calendar;
  const wochen = (abschnitt: string, art: Woche["art"]) =>
    (kalender?.find(({ label }) => label === abschnitt)?.entries ?? []).map(
      (eintrag): Woche => {
        const nummer = Number(eintrag.value ?? falscheForm());
        return {
          nummer,
          art,
          titel:
            art === 3 ? (eintrag.label ?? falscheForm()) : `Woche ${nummer}`,
          start: eintrag.startDate ?? falscheForm(),
          ende: eintrag.endDate ?? falscheForm(),
        };
      },
    );
  const saison = wochen("Regular Season", 2);
  if (saison.length === 0) falscheForm();
  return [...saison, ...wochen("Postseason", 3)];
}

function team(roh: EspnTeam | undefined, tore: number | null): TeamStand {
  return {
    id: roh?.id ?? falscheForm(),
    name: roh?.shortDisplayName ?? "",
    logo: roh?.logo ?? roh?.logos?.[0]?.href ?? null,
    tore,
  };
}

type EspnSpiel = {
  id?: string;
  date?: string;
  status?: {
    displayClock?: string;
    period?: number;
    type?: { state?: string; name?: string };
  };
  competitions?: {
    timeValid?: boolean;
    competitors?: { homeAway?: string; score?: string; team?: EspnTeam }[];
  }[];
};

// „Q3 8:42“, nach dem 4. Viertel „OT 3:10“, in der Pause „Halbzeit“.
function spielzeit(status: EspnSpiel["status"]): string {
  if (status?.type?.name === "STATUS_HALFTIME") return "Halbzeit";
  const periode = status?.period ?? 0;
  const viertel = periode > 4 ? "OT" : `Q${periode}`;
  return `${viertel} ${status?.displayClock ?? ""}`.trim();
}

// Steht ein Team noch nicht fest, nennt ESPN eine negative id (-1, -2).
const istOffen = (spiel: EspnSpiel) =>
  (spiel.competitions?.[0]?.competitors ?? []).some(
    ({ team }) => Number(team?.id) < 0,
  );

// Partien der Woche und die Teams, die spielfrei haben (Bye). Status-Regel wie beim Fußball.
// offen: das Datum jeder Partie, deren Teams noch nicht feststehen. Sie fehlt in partien.
export function leseWoche(
  json: unknown,
  jetzt: Date,
): { partien: Partie[]; spielfrei: TeamStand[]; offen: string[] } {
  const daten = json as {
    events?: EspnSpiel[];
    week?: { teamsOnBye?: EspnTeam[] };
  };
  if (!Array.isArray(daten?.events)) falscheForm();
  const offen = daten.events.filter(istOffen);
  const fest = daten.events.filter((spiel) => !istOffen(spiel));
  const partien = fest.map((roh): Partie => {
    const teilnehmer = roh.competitions?.[0]?.competitors ?? [];
    const anstoss = roh.date ?? falscheForm();
    const zustand = roh.status?.type?.state;
    const zeitOffen =
      zustand === "pre" && roh.competitions?.[0]?.timeValid === false;
    const status: Partie["status"] = ABGESAGT.has(roh.status?.type?.name ?? "")
      ? "abgesagt"
      : zustand === "post"
        ? "vorbei"
        : zustand === "in" ||
            (zustand === "pre" &&
              !zeitOffen &&
              Date.parse(anstoss) <= jetzt.getTime())
          ? "laeuft"
          : "vorher";
    const angepfiffen = status === "laeuft" || status === "vorbei";
    const seite = (art: "home" | "away") => {
      const roheSeite = teilnehmer.find((t) => t.homeAway === art);
      return team(
        roheSeite?.team,
        angepfiffen ? Number(roheSeite?.score ?? 0) : null,
      );
    };
    return {
      id: roh.id ?? falscheForm(),
      anstoss,
      ...(zeitOffen && { zeitOffen }),
      status,
      minute: zustand === "in" ? spielzeit(roh.status) : null,
      heim: seite("home"),
      gast: seite("away"),
      tore: [],
    };
  });
  return {
    partien,
    spielfrei: (daten.week?.teamsOnBye ?? []).map((roh) => team(roh, null)),
    offen: offen.map((spiel) => spiel.date ?? falscheForm()),
  };
}

type EspnGruppe = {
  name?: string;
  children?: EspnGruppe[];
  standings?: {
    entries?: {
      team?: EspnTeam;
      stats?: { name?: string; value?: number }[];
    }[];
  };
};

function zeilen(gruppe: EspnGruppe): NflZeile[] {
  return (gruppe.standings?.entries ?? []).map((eintrag) => {
    const wert = (name: string) =>
      eintrag.stats?.find((stat) => stat.name === name)?.value;
    const { id, name, logo } = team(eintrag.team, null);
    return {
      seed: wert("playoffSeed") ?? null,
      id,
      name,
      logo,
      siege: wert("wins") ?? 0,
      niederlagen: wert("losses") ?? 0,
      unentschieden: wert("ties") ?? 0,
    };
  });
}

// Tabelle mit level=3: Conferences mit je vier Divisions. Beide nach Seed sortiert.
export function leseTabellen(
  json: unknown,
  division: string,
  conference: string,
): { division: NflZeile[]; conference: NflZeile[] } {
  const roheConference = (json as EspnGruppe)?.children?.find(
    ({ name }) => name === conference,
  );
  const roheDivision = roheConference?.children?.find(
    ({ name }) => name === division,
  );
  if (!roheConference || !roheDivision) falscheForm();
  const nachSeed = (a: NflZeile, b: NflZeile) =>
    (a.seed ?? Infinity) - (b.seed ?? Infinity);
  return {
    division: zeilen(roheDivision).sort(nachSeed),
    conference: (roheConference.children ?? []).flatMap(zeilen).sort(nachSeed),
  };
}

// „Tee Higgins 31 Yd pass from Joe Burrow (Evan McPherson Kick)“ → „Higgins 31 Yd pass“: ohne Vorname, Passgeber und Zusatz.
// Was das Kürzel schon sagt („Field Goal“, „Safety“), fällt am Ende weg.
function playText(text: string): string {
  return text
    .replace(/\s*\(.*$/, "")
    .replace(/\s+from\s+.*$/, "")
    .replace(/^\S+\s+/, "")
    .replace(/\s*\b(Field Goal|Safety)$/i, "")
    .replace(/^(Field Goal|Safety)$/i, "");
}

// Kürzel nach der Art des Spielzugs (Plan NFL), sonst das von ESPN.
function kuerzel(art: { text?: string; abbreviation?: string } | undefined) {
  const text = art?.text ?? "";
  if (/touchdown/i.test(text)) return "TD";
  if (/field goal/i.test(text)) return "FG";
  if (/safety/i.test(text)) return "Safety";
  if (/two-point|2pt/i.test(text)) return "2Pt";
  return art?.abbreviation;
}

// Punkte-Spielzüge einer Partie als Zeilen wie Torschützen: „Q2 1:55 TD Higgins 31 Yd pass“, Seite nach dem Team.
export function leseScoringPlays(
  json: unknown,
  heimId: string,
  gastId: string,
): Tor[] {
  const plays = (
    json as {
      scoringPlays?: {
        type?: { text?: string; abbreviation?: string };
        text?: string;
        period?: { number?: number };
        clock?: { displayValue?: string };
        team?: { id?: string };
      }[];
    }
  )?.scoringPlays;
  if (!Array.isArray(plays)) falscheForm();
  // Ein Play ohne passendes Team fällt weg, statt beim falschen Team zu stehen (Review von PR #98).
  return plays.flatMap((play) => {
    const id = play.team?.id;
    if (id !== heimId && id !== gastId) {
      console.error(`Play mit unbekanntem Team ${id}`);
      return [];
    }
    const periode = play.period?.number ?? 0;
    const viertel = periode > 4 ? "OT" : `Q${periode}`;
    const teile = [
      viertel,
      play.clock?.displayValue,
      kuerzel(play.type),
      playText(play.text ?? ""),
    ].filter(Boolean);
    return [
      {
        text: teile.join(" "),
        seite: id === gastId ? ("gast" as const) : ("heim" as const),
      },
    ];
  });
}
