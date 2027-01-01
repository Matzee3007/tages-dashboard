import { expect, test } from "vitest";
import type { Formel1Daten } from "@/lib/kacheln/formel-1/typen";
import type { FussballDaten, Partie } from "@/lib/kacheln/fussball/typen";
import { kurzzeile, startWettbewerb } from "@/lib/kacheln/kurzzeile";
import type { NflDaten } from "@/lib/kacheln/nfl/typen";
import type { KachelAnzeige } from "@/lib/kacheln/typen";

const JETZT = new Date("2026-11-29T16:45:00Z");

const partie = (
  id: string,
  status: Partie["status"],
  anstoss: string,
  heim: [string, string],
  gast: [string, string],
  minute: string | null = null,
): Partie => ({
  id,
  anstoss,
  status,
  minute,
  heim: {
    id: heim[0],
    name: heim[1],
    logo: null,
    tore: status === "vorher" ? null : 1,
  },
  gast: {
    id: gast[0],
    name: gast[1],
    logo: null,
    tore: status === "vorher" ? null : 0,
  },
  tore: [],
});

const fussball = (
  id: string,
  partien: Partie[],
  meinTeam: string[] = [],
): KachelAnzeige => {
  const daten: FussballDaten = {
    art: "fussball",
    titel: "12. Spieltag",
    tage: [],
    partien,
    tabelle: null,
    meinTeam,
    zonen: [],
  };
  return {
    id,
    titel: id,
    aussehen: { farbe: "#000" },
    gruppe: "Sport",
    daten,
    stand: null,
    fehler: false,
  };
};

const f1 = (
  status: "vorher" | "laeuft" | "vorbei",
  winterpause = false,
): KachelAnzeige => {
  const daten: Formel1Daten = {
    art: "formel-1",
    rennen: {
      saison: 2026,
      runde: 22,
      name: "Großer Preis von Katar",
      ort: "Lusail",
      sessions: [
        {
          art: "qualifying",
          name: "Qualifying",
          start: "2026-11-28T18:00:00Z",
          status: "vorbei",
        },
        {
          art: "rennen",
          name: "Rennen",
          start: "2026-11-29T16:00:00Z",
          status,
        },
      ],
    },
    letzteRunde: 23,
    winterpause,
    ergebnis: null,
    fahrer: null,
    teams: null,
    wertungNachRunde: null,
    saisonstart: null,
  };
  return {
    id: "formel-1",
    titel: "Formel 1",
    aussehen: { farbe: "#000" },
    gruppe: "Sport",
    daten,
    stand: null,
    fehler: false,
  };
};

test("eine laufende Partie mit Stand und Minute", () => {
  const kachel = fussball("bundesliga", [
    partie(
      "a",
      "laeuft",
      "2026-11-29T16:30:00Z",
      ["132", "Bayern"],
      ["9", "Paderborn"],
      "11'",
    ),
  ]);
  expect(kurzzeile(kachel)).toEqual({
    text: "Bayern 1:0 Paderborn · 11'",
    live: true,
  });
});

test("ohne Live die nächste Partie von Mein Team, sonst die nächste überhaupt", () => {
  const mitMein = fussball(
    "champions-league",
    [
      partie(
        "x",
        "vorher",
        "2026-12-01T17:45:00Z",
        ["1", "Inter"],
        ["2", "Benfica"],
      ),
      partie(
        "y",
        "vorher",
        "2026-12-08T20:00:00Z",
        ["132", "Bayern"],
        ["1", "Inter"],
      ),
    ],
    ["132"],
  );
  expect(kurzzeile(mitMein)).toEqual({
    text: "Bayern – Inter · Di 8. Dezember, 21:00",
    live: false,
  });
  const ohne = fussball("premier-league", [
    partie(
      "z",
      "vorher",
      "2026-11-30T20:00:00Z",
      ["3", "Man City"],
      ["4", "Tottenham"],
    ),
  ]);
  expect(kurzzeile(ohne)).toEqual({
    text: "Man City – Tottenham · Mo 30. November, 21:00",
    live: false,
  });
});

test("nur beendete Partien: die letzte mit Ergebnis", () => {
  const kachel = fussball("bundesliga", [
    partie(
      "a",
      "vorbei",
      "2026-11-28T14:30:00Z",
      ["5", "Freiburg"],
      ["6", "Stuttgart"],
    ),
  ]);
  expect(kurzzeile(kachel)).toEqual({
    text: "Freiburg 1:0 Stuttgart",
    live: false,
  });
});

test("nach Elfmeterschießen nennt die Kurzzeile dessen Ergebnis", () => {
  const beendet = partie(
    "a",
    "vorbei",
    "2026-11-28T14:30:00Z",
    ["7", "Bradford"],
    ["359", "Arsenal"],
  );
  const kachel = fussball("fa-cup", [
    {
      ...beendet,
      gast: { ...beendet.gast, tore: 1 },
      zusatz: "3:4 i. E.",
    },
  ]);
  expect(kurzzeile(kachel)).toEqual({
    text: "Bradford 1:1 Arsenal · 3:4 i. E.",
    live: false,
  });
});

test("nach Verlängerung endet die Kurzzeile mit „n. V.“", () => {
  const kachel = fussball("dfb-pokal", [
    {
      ...partie(
        "a",
        "vorbei",
        "2026-11-28T14:30:00Z",
        ["5", "Freiburg"],
        ["6", "Stuttgart"],
      ),
      zusatz: "n. V.",
    },
  ]);
  expect(kurzzeile(kachel)?.text).toBe("Freiburg 1:0 Stuttgart · n. V.");
});

test("Formel 1: laufende Session, sonst nächste, in der Winterpause „Winterpause“", () => {
  expect(kurzzeile(f1("laeuft"))).toEqual({
    text: "Lusail · Rennen läuft",
    live: true,
  });
  expect(kurzzeile(f1("vorher"))).toEqual({
    text: "Lusail · Rennen So 17:00",
    live: false,
  });
  expect(kurzzeile(f1("vorbei", true))).toEqual({
    text: "Winterpause",
    live: false,
  });
});

test("eine Kachel ohne Daten ist gerade nicht erreichbar", () => {
  const kachel: KachelAnzeige = {
    ...fussball("nfl", []),
    daten: null,
    fehler: true,
  };
  expect(kurzzeile(kachel)).toEqual({
    text: "gerade nicht erreichbar",
    live: false,
  });
});

test("Startwahl: Live zuerst, dann die nächste Partie von Mein Team, sonst der erste", () => {
  const bl = fussball(
    "bundesliga",
    [
      partie(
        "a",
        "vorher",
        "2026-12-05T14:30:00Z",
        ["132", "Bayern"],
        ["9", "Paderborn"],
      ),
    ],
    ["132"],
  );
  const pl = fussball(
    "premier-league",
    [
      partie(
        "b",
        "vorher",
        "2026-11-30T20:00:00Z",
        ["359", "Arsenal"],
        ["4", "Spurs"],
      ),
    ],
    ["359"],
  );
  expect(startWettbewerb([bl, pl, f1("laeuft")], JETZT)).toBe("formel-1");
  expect(startWettbewerb([bl, pl, f1("vorher")], JETZT)).toBe("premier-league");
  expect(startWettbewerb([fussball("x", []), fussball("y", [])], JETZT)).toBe(
    "x",
  );
});

test("eine Kachel im Fehler mit alten Daten ist gerade nicht erreichbar, nicht live, und nicht die Startwahl", () => {
  const alt: KachelAnzeige = {
    ...fussball("bundesliga", [
      partie(
        "a",
        "laeuft",
        "2026-11-29T16:30:00Z",
        ["132", "Bayern"],
        ["9", "Paderborn"],
        "11'",
      ),
    ]),
    fehler: true,
  };
  expect(kurzzeile(alt)).toEqual({
    text: "gerade nicht erreichbar",
    live: false,
  });
  expect(startWettbewerb([alt, f1("laeuft")], JETZT)).toBe("formel-1");
});

test("laufen mehrere Partien, zeigt die Kurzzeile die von Mein Team", () => {
  const kachel = fussball(
    "bundesliga",
    [
      partie(
        "a",
        "laeuft",
        "2026-11-28T14:30:00Z",
        ["4", "Dortmund"],
        ["5", "Mainz"],
        "23'",
      ),
      partie(
        "b",
        "laeuft",
        "2026-11-28T14:30:00Z",
        ["132", "Bayern"],
        ["9", "Paderborn"],
        "23'",
      ),
    ],
    ["132"],
  );
  expect(kurzzeile(kachel)?.text).toBe("Bayern 1:0 Paderborn · 23'");
});

test("die Startwahl überspringt Wettbewerbe, deren Abruf fehlschlug", () => {
  const pl: KachelAnzeige = {
    ...fussball(
      "premier-league",
      [
        partie(
          "b",
          "vorher",
          "2026-11-30T20:00:00Z",
          ["359", "Arsenal"],
          ["4", "Spurs"],
        ),
      ],
      ["359"],
    ),
    fehler: true,
  };
  const bl = fussball(
    "bundesliga",
    [
      partie(
        "a",
        "vorher",
        "2026-12-05T14:30:00Z",
        ["132", "Bayern"],
        ["9", "Paderborn"],
      ),
    ],
    ["132"],
  );
  expect(startWettbewerb([pl, bl], JETZT)).toBe("bundesliga");
});

test("Steht nur der Tag der nächsten Partie fest, nennt die Kurzzeile keine Uhrzeit", () => {
  const w18: Partie = {
    ...partie(
      "w18",
      "vorher",
      "2027-01-10T05:00Z",
      ["14", "Rams"],
      ["26", "Seahawks"],
    ),
    zeitOffen: true,
  };
  expect(kurzzeile(fussball("nfl", [w18], ["26"]))).toEqual({
    text: "Rams – Seahawks · So 10. Januar",
    live: false,
  });
});

test("Stehen in einer Runde der Playoffs noch keine Teams fest, nennt die Kurzzeile Runde und Tage", () => {
  const daten: NflDaten = {
    art: "nfl",
    titel: "Wild Card",
    playoffs: true,
    tage: ["2027-01-16", "2027-01-17", "2027-01-18"],
    partien: [],
    spielfrei: [],
    offen: 6,
    divisionName: "NFC West",
    division: null,
    conference: null,
    meinTeam: ["26"],
    zonen: [],
  };
  expect(kurzzeile({ ...fussball("nfl", []), daten })).toEqual({
    text: "Wild Card · Sa 16. – Mo 18. Januar",
    live: false,
  });
});
