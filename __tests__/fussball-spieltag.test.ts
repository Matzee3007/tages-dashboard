// @vitest-environment node
import { expect, test } from "vitest";
import type { Partie, TabellenZeile } from "@/lib/kacheln/fussball/typen";
import {
  mitMeinTeam,
  nachAnstoss,
  sortierePartien,
  tabellenAusschnitt,
  kurzerAusschnitt,
  spieltagTitel,
  tagDerAuswahl,
  waehleSpieltag,
} from "@/lib/kacheln/fussball/spieltag";

const TAGE = [
  "2026-11-06",
  "2026-11-07",
  "2026-11-08",
  "2026-11-20",
  "2026-11-21",
  "2026-11-22",
];

test("wählt den Block bis Mitternacht des Folgetags", () => {
  // 9.11. 23:59 deutscher Zeit
  expect(waehleSpieltag(TAGE, null, new Date("2026-11-09T22:59:00Z"))).toEqual([
    "2026-11-06",
    "2026-11-07",
    "2026-11-08",
  ]);
  // 10.11. 00:00 deutscher Zeit
  expect(waehleSpieltag(TAGE, null, new Date("2026-11-09T23:00:00Z"))).toEqual([
    "2026-11-20",
    "2026-11-21",
    "2026-11-22",
  ]);
});

test("nach dem letzten Block bleibt der letzte", () => {
  expect(waehleSpieltag(TAGE, null, new Date("2026-12-24T12:00:00Z"))).toEqual([
    "2026-11-20",
    "2026-11-21",
    "2026-11-22",
  ]);
});

// Premier League: 12. Spieltag Sa–Mo, 13. Spieltag gleich am Dienstag
const ENGLISCHE_WOCHE = [
  "2026-11-28",
  "2026-11-29",
  "2026-11-30",
  "2026-12-01",
];
const SPIELPLAN_ENGLISCHE_WOCHE = new Map([
  ["2026-11-28", 12],
  ["2026-11-29", 12],
  ["2026-11-30", 12],
  ["2026-12-01", 13],
]);

test("trennt den Block, wo die Nummer des Spieltags wechselt", () => {
  // Mo 30.11. 20:00 deutscher Zeit
  expect(
    waehleSpieltag(
      ENGLISCHE_WOCHE,
      SPIELPLAN_ENGLISCHE_WOCHE,
      new Date("2026-11-30T19:00:00Z"),
    ),
  ).toEqual(["2026-11-28", "2026-11-29", "2026-11-30"]);
});

test("am Tag nach dem letzten Spiel gilt schon der nächste Spieltag, wenn er dann beginnt", () => {
  // Di 1.12. 0:00 deutscher Zeit
  expect(
    waehleSpieltag(
      ENGLISCHE_WOCHE,
      SPIELPLAN_ENGLISCHE_WOCHE,
      new Date("2026-11-30T23:00:00Z"),
    ),
  ).toEqual(["2026-12-01"]);
});

test("ein Nachholspiel direkt nach dem Spieltag bleibt in seinem Block", () => {
  // Bundesliga: 10. Spieltag Fr–So, am Montag ein Nachholspiel vom 5.
  const tage = ["2026-11-27", "2026-11-28", "2026-11-29", "2026-11-30"];
  const spielplan = new Map([
    ["2026-11-27", 10],
    ["2026-11-28", 10],
    ["2026-11-29", 10],
    ["2026-11-30", 5],
  ]);
  // Mo 30.11. 12:00 deutscher Zeit
  expect(
    waehleSpieltag(tage, spielplan, new Date("2026-11-30T11:00:00Z")),
  ).toEqual(tage);
});

test("fehlt ein Tag im Spielplan, zählt die letzte bekannte Nummer des Blocks", () => {
  // Sonntag fehlt im Spielplan, Montag beginnt der 13. Spieltag
  const tage = ["2026-11-28", "2026-11-29", "2026-11-30"];
  const spielplan = new Map([
    ["2026-11-28", 12],
    ["2026-11-30", 13],
  ]);
  // So 29.11. 20:00 deutscher Zeit
  expect(
    waehleSpieltag(tage, spielplan, new Date("2026-11-29T19:00:00Z")),
  ).toEqual(["2026-11-28", "2026-11-29"]);
});

const SPIELPLAN = new Map([
  ["2026-11-06", 9],
  ["2026-11-07", 9],
  ["2026-11-08", 9],
  ["2026-11-18", 5],
]);

test("Titel mit Nummer", () => {
  expect(
    spieltagTitel(["2026-11-06", "2026-11-07", "2026-11-08"], SPIELPLAN),
  ).toBe("9. Spieltag");
});

test("Nachholspiel", () => {
  expect(spieltagTitel(["2026-11-18"], SPIELPLAN)).toBe("Nachholspiel");
});

test("ohne Spielplan keine Nummer", () => {
  expect(spieltagTitel(["2026-11-06"], null)).toBeNull();
  expect(spieltagTitel(["2026-12-24"], SPIELPLAN)).toBeNull();
});

function partie(
  id: string,
  anstoss: string,
  heim: string,
  gast: string,
): Partie {
  const team = (name: string) => ({ id: name, name, logo: null, tore: null });
  return {
    id,
    anstoss,
    status: "vorher",
    minute: null,
    heim: team(heim),
    gast: team(gast),
    tore: [],
  };
}

test("mitMeinTeam: Mein Team spielt daheim, auswärts oder gar nicht", () => {
  const p = partie("a", "2026-11-07T14:30Z", "Mainz", "Bayern");
  expect(mitMeinTeam(p, ["Mainz"])).toBe(true);
  expect(mitMeinTeam(p, ["Bayern"])).toBe(true);
  expect(mitMeinTeam(p, ["Köln"])).toBe(false);
});

test("nach Tag, darin Mein Team zuerst, dann nach Anstoß und Heimteam", () => {
  const partien = [
    partie("a", "2026-11-08T14:30Z", "Köln", "Leverkusen"),
    partie("b", "2026-11-07T14:30Z", "Paderborn", "Frankfurt"),
    partie("c", "2026-11-07T14:30Z", "Mainz", "Bayern"),
    partie("d", "2026-11-06T19:30Z", "HSV", "Gladbach"),
    partie("e", "2026-11-07T14:30Z", "Dortmund", "Elversberg"),
  ];
  expect(sortierePartien(partien, ["Bayern"]).map((p) => p.id)).toEqual([
    "d",
    "c",
    "e",
    "b",
    "a",
  ]);
});

test("nachAnstoss: früheste zuerst, die übergebene Liste bleibt unverändert", () => {
  const partien = [
    partie("b", "2026-11-07T14:30Z", "Mainz", "Bayern"),
    partie("c", "2026-11-08T14:30Z", "Köln", "Leverkusen"),
    partie("a", "2026-11-06T19:30Z", "HSV", "Gladbach"),
  ];
  expect(nachAnstoss(partien).map((p) => p.id)).toEqual(["a", "b", "c"]);
  expect(partien.map((p) => p.id)).toEqual(["b", "c", "a"]);
});

const TABELLE: TabellenZeile[] = Array.from({ length: 18 }, (_, i) => ({
  platz: i + 1,
  id: `t${i + 1}`,
  name: `Team ${i + 1}`,
  logo: null,
  spiele: 9,
  differenz: 0,
  punkte: 30 - i,
}));

function plaetze(ausschnitt: (TabellenZeile | null)[]) {
  return ausschnitt.map((zeile) => zeile?.platz ?? null);
}

test("Ausschnitt um Mein Team", () => {
  expect(plaetze(tabellenAusschnitt(TABELLE, ["t6"]))).toEqual([
    1,
    null,
    4,
    5,
    6,
    7,
    8,
  ]);
  expect(plaetze(tabellenAusschnitt(TABELLE, ["t1"]))).toEqual([1, 2, 3]);
  expect(plaetze(tabellenAusschnitt(TABELLE, ["t2"]))).toEqual([1, 2, 3, 4]);
  expect(plaetze(tabellenAusschnitt(TABELLE, ["t18"]))).toEqual([
    1,
    null,
    16,
    17,
    18,
  ]);
  expect(plaetze(tabellenAusschnitt(TABELLE, []))).toEqual([1, 2, 3, 4, 5]);
});

test("tagDerAuswahl: heute, sonst der nächste Tag mit Partien, sonst der letzte", () => {
  const p = (anstoss: string) => ({
    id: anstoss,
    anstoss,
    status: "vorher" as const,
    minute: null,
    heim: { id: "1", name: "A", logo: null, tore: null },
    gast: { id: "2", name: "B", logo: null, tore: null },
    tore: [],
  });
  const partien = [
    p("2026-11-27T19:30:00Z"),
    p("2026-11-28T14:30:00Z"),
    p("2026-11-29T16:30:00Z"),
  ];
  expect(tagDerAuswahl(partien, new Date("2026-11-28T10:00:00Z"))).toBe(
    "2026-11-28",
  );
  expect(tagDerAuswahl(partien, new Date("2026-11-25T10:00:00Z"))).toBe(
    "2026-11-27",
  );
  expect(tagDerAuswahl(partien, new Date("2026-12-02T10:00:00Z"))).toBe(
    "2026-11-29",
  );
  expect(tagDerAuswahl([], new Date("2026-12-02T10:00:00Z"))).toBeNull();
});

test("kurzerAusschnitt: 4 Zeilen, Mein Team immer dabei", () => {
  const z = (platz: number) => ({ platz, id: `t${platz}` });
  const vorne = [z(1), z(2), z(3), z(4), z(5)];
  expect(kurzerAusschnitt(vorne, ["t2"])).toEqual([z(1), z(2), z(3), z(4)]);
  // Mein Team auf Platz 10: Platz 1, Lücke, dann Mein Team mit je einem Nachbarn.
  const hinten = [z(1), null, z(8), z(9), z(10), z(11), z(12)];
  expect(kurzerAusschnitt(hinten, ["t10"])).toEqual([
    z(1),
    null,
    z(9),
    z(10),
    z(11),
  ]);
  expect(kurzerAusschnitt(hinten, [])).toEqual([z(1), null, z(8), z(9)]);
});

test("kurzerAusschnitt: zwei Teams unter Mein Team, beide mit Nachbarn", () => {
  const z = (platz: number) => ({ platz, id: `t${platz}` });
  const liste = Array.from({ length: 20 }, (_, i) => z(i + 1));
  expect(kurzerAusschnitt(liste, ["t2", "t15"])).toEqual([
    z(1),
    z(2),
    z(3),
    null,
    z(14),
    z(15),
    z(16),
  ]);
});

test("tagDerAuswahl: ein Spiel, das über Mitternacht noch läuft, zeigt seinen Tag", () => {
  const p = (anstoss: string, status: "vorher" | "laeuft") => ({
    id: anstoss,
    anstoss,
    status,
    minute: null,
    heim: { id: "1", name: "A", logo: null, tore: null },
    gast: { id: "2", name: "B", logo: null, tore: null },
    tore: [],
  });
  const partien = [
    p("2026-11-24T20:00:00Z", "laeuft"),
    p("2026-11-25T17:45:00Z", "vorher"),
  ];
  expect(tagDerAuswahl(partien, new Date("2026-11-24T23:10:00Z"))).toBe(
    "2026-11-24",
  );
});
