// @vitest-environment node
import { expect, test, vi } from "vitest";
import dfb from "@/__tests__/fixtures/pokal-dfb.json";
import fa from "@/__tests__/fixtures/pokal-fa.json";
import { DFB, FA, rohePartie } from "@/__tests__/pokal-beispiel";
import type { Partie } from "@/lib/kacheln/fussball/typen";
import {
  baumSpalten,
  leseRunden,
  saisonVon,
  waehleRunde,
} from "@/lib/kacheln/pokal/runden";

// Echte Antworten von ESPN vom 2026-12-29, gekürzt auf die gelesenen Felder.
const JETZT = new Date("2026-12-29T12:00:00Z");
const DFB_RUNDEN = leseRunden([dfb["2026"], dfb["2027"]], 2026, DFB, JETZT);
const FA_RUNDEN = leseRunden([fa["2026"], fa["2027"]], 2026, FA, JETZT);

const am = (iso: string) => new Date(iso);

test("eine Saison beginnt am 1. Juli", () => {
  expect(saisonVon(am("2026-12-29T12:00:00Z"))).toBe(2026);
  // In Deutschland ist schon Neujahr, die Saison bleibt dieselbe.
  expect(saisonVon(am("2026-12-31T23:30:00Z"))).toBe(2026);
  expect(saisonVon(am("2027-06-30T12:00:00Z"))).toBe(2026);
  expect(saisonVon(am("2027-07-01T12:00:00Z"))).toBe(2027);
});

test("ordnet die Partien ihren Runden zu, nicht ausgeloste bleiben leer", () => {
  expect(DFB_RUNDEN.map((runde) => runde.gespielt.length)).toEqual([
    32, 16, 8, 4, 0, 0,
  ]);
  expect(FA_RUNDEN.map((runde) => runde.gespielt.length)).toEqual([
    40, 20, 32, 0, 0, 0, 0, 0,
  ]);
});

test("Partien der Vorsaison im selben Jahr zählen nicht", () => {
  const vorsaison = dfb["2026"].events.filter((e) => e.season.year === 2025);
  expect(vorsaison.length).toBeGreaterThan(0);
  const ids = DFB_RUNDEN.flatMap((runde) => runde.gespielt.map((p) => p.id));
  for (const { id } of vorsaison) expect(ids).not.toContain(id);
});

test("die Runde bleibt über ihre Lücke stehen", () => {
  const name = (iso: string) => waehleRunde(DFB_RUNDEN, am(iso)).name;
  expect(name("2026-12-03T12:00:00Z")).toBe("Achtelfinale");
  expect(name("2026-12-29T12:00:00Z")).toBe("Viertelfinale");
  expect(name("2027-02-05T12:00:00Z")).toBe("Viertelfinale");
});

test("ohne Auslosung der nächsten bleibt die letzte Runde", () => {
  expect(waehleRunde(DFB_RUNDEN, am("2027-02-20T12:00:00Z")).name).toBe(
    "Viertelfinale",
  );
});

test("nach Mitternacht des Folgetags kommt die nächste ausgeloste Runde", () => {
  const vierte = {
    events: [
      rohePartie(
        "r4",
        "2027-02-13T15:00Z",
        "fourth-round",
        ["359", "Arsenal"],
        ["363", "Chelsea"],
      ),
    ],
  };
  const runden = leseRunden([fa["2026"], fa["2027"], vierte], 2026, FA, JETZT);
  expect(waehleRunde(runden, JETZT).name).toBe("3. Runde");
  expect(waehleRunde(runden, am("2027-01-12T22:00:00Z")).name).toBe("3. Runde");
  expect(waehleRunde(runden, am("2027-01-13T12:00:00Z")).name).toBe("4. Runde");
});

test("ein unbekanntes Team behält den Namen von ESPN, ohne Meldung", () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const runden = leseRunden([dfb["2026"]], 2026, DFB, JETZT);
  const namen = runden[0].gespielt.map((partie) => partie.heim.name);
  expect(namen).toContain("HEBC");
  expect(log).not.toHaveBeenCalled();
  log.mockRestore();
});

test("wirft bei falscher Form", () => {
  expect(() => leseRunden([{}], 2026, DFB, JETZT)).toThrow(
    "Unerwartete Antwort von ESPN",
  );
});

const paarung = (partie: Partie | null) =>
  partie && `${partie.heim.name} – ${partie.gast.name}`;

// DFB-Pokal mit weiteren Partien von Hand, z. B. einem ausgelosten Halbfinale.
const dfbMit = (...partien: ReturnType<typeof rohePartie>[]) =>
  baumSpalten(
    leseRunden(
      [dfb["2026"], dfb["2027"], { events: partien }],
      2026,
      DFB,
      JETZT,
    ),
  );
const HALBFINALE_BAYERN_KIEL = rohePartie(
  "hf1",
  "2027-04-20T18:45Z",
  "semifinals",
  ["132", "Bayern"],
  ["7884", "Holstein Kiel"],
);
const HALBFINALE_FRANKFURT_LEIPZIG = rohePartie(
  "hf2",
  "2027-04-21T18:45Z",
  "semifinals",
  ["125", "Frankfurt"],
  ["11420", "RB Leipzig"],
);

test("der Baum beginnt mit dem Achtelfinale, je zwei Partien führen zu ihrem Viertelfinale", () => {
  const spalten = baumSpalten(DFB_RUNDEN);
  expect(spalten.map((s) => [s.name, s.plaetze.length, s.verbunden])).toEqual([
    ["Achtelfinale", 8, false],
    ["Viertelfinale", 4, true],
    ["Halbfinale", 2, false],
    ["Finale", 1, false],
  ]);
  expect(spalten[0].plaetze.map(paarung)).toEqual([
    "Frankfurt – Dortmund",
    "Kaiserslautern – Freiburg",
    "Bochum – Augsburg",
    "Bayern – Hertha",
    "Kiel – Köln",
    "Stuttgart – Dresden",
    "Gladbach – Darmstadt",
    "Leverkusen – Leipzig",
  ]);
  expect(spalten[1].plaetze.map(paarung)).toEqual([
    "Frankfurt – Freiburg",
    "Augsburg – Bayern",
    "Kiel – Stuttgart",
    "Darmstadt – Leipzig",
  ]);
  expect([...spalten[2].plaetze, ...spalten[3].plaetze]).toEqual([
    null,
    null,
    null,
  ]);
});

test("nach der Auslosung des Halbfinales ordnen sich die Runden davor neu", () => {
  const spalten = dfbMit(HALBFINALE_BAYERN_KIEL, HALBFINALE_FRANKFURT_LEIPZIG);
  expect(spalten[1].plaetze.map(paarung)).toEqual([
    "Augsburg – Bayern",
    "Kiel – Stuttgart",
    "Frankfurt – Freiburg",
    "Darmstadt – Leipzig",
  ]);
  expect(spalten[0].plaetze.slice(0, 2).map(paarung)).toEqual([
    "Bochum – Augsburg",
    "Bayern – Hertha",
  ]);
  expect(spalten.map((s) => s.verbunden)).toEqual([false, true, true, false]);
});

test("ist erst ein Halbfinale bekannt, bleibt der andere Platz leer und ohne Linien", () => {
  const [, viertelfinale, halbfinale] = dfbMit(HALBFINALE_BAYERN_KIEL);
  expect(halbfinale.plaetze.map(paarung)).toEqual(["Bayern – Kiel", null]);
  expect(halbfinale.verbunden).toBe(false);
  expect(viertelfinale.plaetze).toHaveLength(4);
  expect(viertelfinale.verbunden).toBe(true);
});
