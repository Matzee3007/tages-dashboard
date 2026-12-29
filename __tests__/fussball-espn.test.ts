// @vitest-environment node
import { expect, test, vi } from "vitest";
import { TEAMS_BUNDESLIGA } from "@/lib/einstellungen";
import {
  leseKalender,
  leseTageDerPartien,
  leseTabelle,
  leseTag,
} from "@/lib/kacheln/fussball/espn";

// Ausschnitte echter Antworten von ESPN vom 2026-11-08, gekürzt auf die gelesenen Felder.

const JETZT = new Date("2026-11-08T17:45:00Z");

function team(
  id: string,
  kurz: string,
  homeAway: "home" | "away",
  score?: string,
): {
  homeAway: "home" | "away";
  score?: string;
  shootoutScore?: number;
  winner?: boolean;
  team: { id: string; shortDisplayName: string; logo: string };
} {
  return {
    homeAway,
    score,
    team: {
      id,
      shortDisplayName: kurz,
      logo: `https://a.espncdn.com/i/teamlogos/soccer/500/${id}.png`,
    },
  };
}

function tor(
  name: string,
  minute: string,
  teamId: string,
  zusatz: { ownGoal?: boolean; penaltyKick?: boolean } = {},
) {
  return {
    scoringPlay: true,
    ownGoal: zusatz.ownGoal ?? false,
    penaltyKick: zusatz.penaltyKick ?? false,
    clock: { displayValue: minute },
    team: { id: teamId },
    athletesInvolved: [{ shortName: name }],
  };
}

function partie(
  felder: {
    id?: string;
    date?: string;
    state?: "pre" | "in" | "post" | null;
    name?: string;
    displayClock?: string;
    heim?: ReturnType<typeof team>;
    gast?: ReturnType<typeof team>;
    details?: unknown[];
  } = {},
) {
  return {
    id: felder.id ?? "1",
    date: felder.date ?? "2026-11-08T14:30Z",
    status: {
      displayClock: felder.displayClock ?? "90'+6'",
      type: {
        state: felder.state === null ? undefined : (felder.state ?? "post"),
        name: felder.name,
      },
    },
    competitions: [
      {
        competitors: [
          felder.heim ?? team("122", "Cologne", "home", "1"),
          felder.gast ?? team("131", "Leverkusen", "away", "2"),
        ],
        details: felder.details ?? [],
      },
    ],
  };
}

test("liest die Tage des Kalenders", () => {
  const json = {
    leagues: [
      {
        calendar: [
          "2026-11-06T08:00Z",
          "2026-11-07T08:00Z",
          "2026-11-08T08:00Z",
          "2026-11-20T08:00Z",
        ],
      },
    ],
  };
  expect(leseKalender(json)).toEqual([
    "2026-11-06",
    "2026-11-07",
    "2026-11-08",
    "2026-11-20",
  ]);
});

test("liest eine beendete Partie mit Toren", () => {
  const json = {
    events: [
      partie({
        details: [
          tor("A. García", "7'", "131"),
          { scoringPlay: false, clock: { displayValue: "30'" } },
          tor("P. Schick", "85'", "131"),
          tor("S. El Mala", "90'+2'", "122"),
        ],
      }),
    ],
  };
  expect(leseTag(json, JETZT, TEAMS_BUNDESLIGA)).toEqual([
    {
      id: "1",
      anstoss: "2026-11-08T14:30Z",
      status: "vorbei",
      minute: null,
      heim: {
        id: "122",
        name: "Köln",
        logo: "https://a.espncdn.com/i/teamlogos/soccer/500/122.png",
        tore: 1,
      },
      gast: {
        id: "131",
        name: "Leverkusen",
        logo: "https://a.espncdn.com/i/teamlogos/soccer/500/131.png",
        tore: 2,
      },
      tore: [
        { text: "García 7'", seite: "gast" },
        { text: "Schick 85'", seite: "gast" },
        { text: "El Mala 90+2'", seite: "heim" },
      ],
    },
  ]);
});

test("Eigentor und Elfmeter bekommen einen Zusatz", () => {
  const json = {
    events: [
      partie({
        details: [
          tor("T. Müller", "12'", "131", { ownGoal: true }),
          tor("H. Kane", "30'", "122", { penaltyKick: true }),
        ],
      }),
    ],
  };
  expect(
    leseTag(json, JETZT, TEAMS_BUNDESLIGA)[0].tore.map((t) => t.text),
  ).toEqual(["Müller 12' (ET)", "Kane 30' (E)"]);
});

test("ein Eigentor gehört zum Team, dem ESPN es gutschreibt", () => {
  const json = {
    events: [
      partie({ details: [tor("J. Tah", "12'", "122", { ownGoal: true })] }),
    ],
  };
  expect(leseTag(json, JETZT, TEAMS_BUNDESLIGA)[0].tore).toEqual([
    { text: "Tah 12' (ET)", seite: "heim" },
  ]);
});

test("ein Tor ohne passendes Team steht beim Heimteam und wird gemeldet", () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const json = { events: [partie({ details: [tor("X. Y", "5'", "999")] })] };
  expect(leseTag(json, JETZT, TEAMS_BUNDESLIGA)[0].tore[0].seite).toBe("heim");
  expect(
    log.mock.calls.some((aufruf) => String(aufruf[0]).includes("999")),
  ).toBe(true);
  log.mockRestore();
});

test("liest eine laufende Partie", () => {
  const json = {
    events: [
      partie({
        date: "2026-11-08T16:30Z",
        state: "in",
        displayClock: "56'",
        heim: team("126", "Freiburg", "home", "0"),
        gast: team("598", "Union Berlin", "away", "0"),
      }),
    ],
  };
  const [laufend] = leseTag(json, JETZT, TEAMS_BUNDESLIGA);
  expect(laufend.status).toBe("laeuft");
  expect(laufend.minute).toBe("56'");
  expect(laufend.heim.tore).toBe(0);
  expect(laufend.gast.name).toBe("Union");
});

test("pre nach Anstoß zählt als laufend", () => {
  const json = {
    events: [partie({ date: "2026-11-08T17:30Z", state: "pre" })],
  };
  const [partieNachAnstoss] = leseTag(json, JETZT, TEAMS_BUNDESLIGA);
  expect(partieNachAnstoss.status).toBe("laeuft");
  expect(partieNachAnstoss.minute).toBeNull();
});

test("offene Partie hat keine Tore", () => {
  const json = {
    events: [partie({ date: "2026-11-08T18:30Z", state: "pre" })],
  };
  const [offen] = leseTag(json, JETZT, TEAMS_BUNDESLIGA);
  expect(offen.status).toBe("vorher");
  expect(offen.heim.tore).toBeNull();
  expect(offen.gast.tore).toBeNull();
});

test("fehlende id nimmt den Namen von ESPN und meldet sie", () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const json = {
    events: [partie({ gast: team("999", "Neustadt", "away", "0") })],
  };
  expect(leseTag(json, JETZT, TEAMS_BUNDESLIGA)[0].gast.name).toBe("Neustadt");
  expect(log).toHaveBeenCalledWith("Team 999 fehlt in der Namensliste");
  log.mockRestore();
});

test("wirft bei falscher Form", () => {
  expect(() => leseTag({}, JETZT, TEAMS_BUNDESLIGA)).toThrow(
    "Unerwartete Antwort von ESPN",
  );
  expect(() => leseKalender({})).toThrow("Unerwartete Antwort von ESPN");
});

function tabellenEintrag(
  id: string,
  kurz: string,
  werte: {
    rank: number;
    gamesPlayed: number;
    pointDifferential: number;
    points: number;
  },
) {
  return {
    team: {
      id,
      shortDisplayName: kurz,
      logos: [
        { href: `https://a.espncdn.com/i/teamlogos/soccer/500/${id}.png` },
      ],
    },
    stats: Object.entries(werte).map(([name, value]) => ({ name, value })),
  };
}

test("liest die Tabelle", () => {
  const json = {
    children: [
      {
        standings: {
          entries: [
            tabellenEintrag("124", "Dortmund", {
              rank: 2,
              gamesPlayed: 9,
              pointDifferential: 9,
              points: 21,
            }),
            tabellenEintrag("132", "Bayern", {
              rank: 1,
              gamesPlayed: 9,
              pointDifferential: 20,
              points: 21,
            }),
          ],
        },
      },
    ],
  };
  expect(leseTabelle(json, TEAMS_BUNDESLIGA)).toEqual([
    {
      platz: 1,
      id: "132",
      name: "Bayern",
      logo: "https://a.espncdn.com/i/teamlogos/soccer/500/132.png",
      spiele: 9,
      differenz: 20,
      punkte: 21,
    },
    {
      platz: 2,
      id: "124",
      name: "Dortmund",
      logo: "https://a.espncdn.com/i/teamlogos/soccer/500/124.png",
      spiele: 9,
      differenz: 9,
      punkte: 21,
    },
  ]);
  expect(() => leseTabelle({}, TEAMS_BUNDESLIGA)).toThrow(
    "Unerwartete Antwort von ESPN",
  );
});

test("abgesagte oder verlegte Partie ist weder vorbei noch live", () => {
  const json = {
    events: [
      partie({ id: "a", state: "post", name: "STATUS_POSTPONED" }),
      partie({
        id: "b",
        state: "pre",
        name: "STATUS_CANCELED",
        date: "2026-11-08T14:30Z",
      }),
    ],
  };
  const [verlegt, abgesagt] = leseTag(json, JETZT, TEAMS_BUNDESLIGA);
  expect(verlegt.status).toBe("abgesagt");
  expect(verlegt.heim.tore).toBeNull();
  expect(abgesagt.status).toBe("abgesagt");
});

// Holstein Kiel – Hoffenheim, 2. Runde im DFB-Pokal am 2026-10-28, Felder wie von ESPN.
test("Elfmeterschießen zählt nicht als Tore, sondern als Zusatz mit Sieger", () => {
  const elfmeter = (minute: string, teamId: string) => ({
    ...tor("X. Schütze", minute, teamId, { penaltyKick: true }),
    shootout: true,
  });
  const json = {
    events: [
      partie({
        name: "STATUS_FINAL_PEN",
        heim: {
          ...team("7884", "Holstein Kiel", "home", "1"),
          shootoutScore: 4,
          winner: true,
        },
        gast: {
          ...team("7911", "Hoffenheim", "away", "1"),
          shootoutScore: 3,
          winner: false,
        },
        details: [
          ...["122'", "123'", "124'", "127'"].map((m) => elfmeter(m, "7884")),
          ...["123'", "126'", "127'"].map((m) => elfmeter(m, "7911")),
          tor("A. Eins", "11'", "7884"),
          tor("B. Zwei", "23'", "7911"),
        ],
      }),
    ],
  };
  const teams = [...TEAMS_BUNDESLIGA, { espn: "7884", name: "Kiel" }];
  const [gelesen] = leseTag(json, JETZT, teams);
  expect(gelesen.tore.map((t) => t.text)).toEqual(["Eins 11'", "Zwei 23'"]);
  expect(gelesen.zusatz).toBe("4:3 i. E.");
  expect(gelesen.sieger).toBe("heim");
});

test("nach Verlängerung steht der Zusatz n. V., der Sieger kommt von ESPN", () => {
  const json = {
    events: [
      partie({
        name: "STATUS_FINAL_AET",
        heim: { ...team("131", "Leverkusen", "home", "4"), winner: false },
        gast: { ...team("11420", "RB Leipzig", "away", "5"), winner: true },
      }),
    ],
  };
  const [gelesen] = leseTag(json, JETZT, TEAMS_BUNDESLIGA);
  expect(gelesen.zusatz).toBe("n. V.");
  expect(gelesen.sieger).toBe("gast");
});

test("ohne bekannten Zustand gilt eine Partie nicht als laufend", () => {
  const json = {
    events: [partie({ state: null, date: "2026-11-08T14:30Z" })],
  };
  expect(leseTag(json, JETZT, TEAMS_BUNDESLIGA)[0].status).toBe("vorher");
});

test("ein Kalender in anderer Form wirft", () => {
  expect(() =>
    leseKalender({ leagues: [{ calendar: [{ label: "Spieltag 9" }] }] }),
  ).toThrow("Unerwartete Antwort von ESPN");
});

test("Tage der Partien nach deutscher Zeit, ohne Doppelte, aufsteigend", () => {
  expect(
    leseTageDerPartien({
      events: [
        { date: "2026-11-25T20:00Z" },
        { date: "2026-11-24T17:45Z" },
        { date: "2026-11-24T20:00Z" },
        { date: "2026-11-24T23:30Z" },
      ],
    }),
  ).toEqual(["2026-11-24", "2026-11-25"]);
  expect(() => leseTageDerPartien({})).toThrow("Unerwartete Antwort von ESPN");
  expect(() => leseTageDerPartien({ events: [{ date: "TBD" }] })).toThrow(
    "Unerwartete Antwort von ESPN",
  );
});
