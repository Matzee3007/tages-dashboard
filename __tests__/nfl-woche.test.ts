import { expect, test } from "vitest";
import type { Woche } from "@/lib/kacheln/nfl/espn";
import { waehleWoche } from "@/lib/kacheln/nfl/woche";

// Kalender von ESPN: Woche 11 vom 18.11. 08:00Z bis 25.11. 07:59Z, Woche 12 bis 02.12. 07:59Z, Woche 18 als letzte.
// Danach die vier Runden der Playoffs, der Super Bowl als letzte.
const PLAYOFFS = [
  "Wild Card",
  "Divisional Round",
  "Conference Championships",
  "Super Bowl",
];
const WOCHEN: Woche[] = Array.from({ length: 22 }, (_, i) => {
  const start = new Date(Date.UTC(2026, 8, 9, 8) + i * 7 * 86_400_000);
  const ende = new Date(start.getTime() + 7 * 86_400_000 - 60_000);
  return {
    ...(i < 18
      ? { nummer: i + 1, art: 2 as const, titel: `Woche ${i + 1}` }
      : { nummer: i - 17, art: 3 as const, titel: PLAYOFFS[i - 18] }),
    start: start.toISOString().replace(":00.000", ""),
    ende: ende.toISOString().replace(":00.000", ""),
  };
});

// Deutsche Spieltage: Woche 11 Fr 20., So 22., Mo 23., Di 24.; Woche 12 Do 26. bis Di 1. Dezember.
const TAGE: Record<string, string[]> = {
  "Woche 11": ["2026-11-20", "2026-11-22", "2026-11-23", "2026-11-24"],
  "Woche 12": [
    "2026-11-26",
    "2026-11-27",
    "2026-11-29",
    "2026-11-30",
    "2026-12-01",
  ],
  "Woche 18": ["2027-01-10", "2027-01-11"],
  "Wild Card": ["2027-01-16", "2027-01-17", "2027-01-18", "2027-01-19"],
  "Divisional Round": ["2027-01-23", "2027-01-24"],
};
const tageJeWoche = (woche: Woche) => TAGE[woche.titel];
const gewaehlt = (zeit: string) =>
  waehleWoche(WOCHEN, tageJeWoche, new Date(zeit)).titel;

test("die Wochen des Kalenders passen zum Fixture", () => {
  expect(WOCHEN[10].start).toBe("2026-11-18T08:00Z");
  expect(WOCHEN[11].start).toBe("2026-11-25T08:00Z");
});

test("am Dienstag nach dem Montagsspiel gilt die alte Woche", () => {
  expect(gewaehlt("2026-11-24T10:00:00Z")).toBe("Woche 11");
});

test("am Mittwoch bleibt die alte Woche bis Mitternacht, obwohl der Kalender schon die neue nennt", () => {
  expect(gewaehlt("2026-11-25T11:00:00Z")).toBe("Woche 11");
});

test("ab Donnerstag 0 Uhr deutscher Zeit gilt die neue Woche", () => {
  expect(gewaehlt("2026-11-25T23:30:00Z")).toBe("Woche 12");
});

test("vor der ersten Woche gilt Woche 1, nach der letzten Runde bleibt der Super Bowl", () => {
  expect(gewaehlt("2026-08-01T12:00:00Z")).toBe("Woche 1");
  expect(gewaehlt("2027-02-20T12:00:00Z")).toBe("Super Bowl");
});

test("ohne Tage der Vorwoche gilt die Woche des Kalenders", () => {
  expect(
    waehleWoche(WOCHEN, () => undefined, new Date("2026-11-25T11:00:00Z"))
      .titel,
  ).toBe("Woche 12");
});

test("nach Woche 18 kommt die Wild Card", () => {
  expect(gewaehlt("2027-01-12T11:00:00Z")).toBe("Woche 18");
  expect(gewaehlt("2027-01-13T11:00:00Z")).toBe("Wild Card");
});

test("eine Runde der Playoffs bleibt wie eine Woche bis Mitternacht nach dem Tag ihres letzten Spiels", () => {
  expect(gewaehlt("2027-01-20T11:00:00Z")).toBe("Wild Card");
  expect(gewaehlt("2027-01-20T23:30:00Z")).toBe("Divisional Round");
});
