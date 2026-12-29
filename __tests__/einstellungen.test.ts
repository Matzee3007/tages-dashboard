// @vitest-environment node
import { expect, test } from "vitest";
import { DFB, FA } from "@/__tests__/pokal-beispiel";
import {
  KACHELN,
  TEAMS_CHAMPIONS_LEAGUE,
  type FussballEinstellung,
  type KachelEinstellung,
} from "@/lib/einstellungen";
import { HEUTE, reiterVon } from "@/lib/kacheln/reiter";

test("eine Tabelle von football-data.org verlangt die ids von football-data.org", () => {
  // npm run typecheck wird rot, wenn der Typ ein Team ohne footballData erlaubt.
  // @ts-expect-error Team ohne footballData
  const einstellung: FussballEinstellung = {
    id: "champions-league",
    art: "fussball",
    titel: "Champions League",
    espn: "uefa.champions",
    kalender: { art: "spielplan" },
    spielplan: { art: "football-data", wettbewerb: "CL" },
    tabelle: { art: "football-data", wettbewerb: "CL" },
    teams: [{ espn: "132", name: "Bayern" }],
    meinTeam: ["132"],
    zonen: [],
  };
  expect(einstellung.teams).toHaveLength(1);
});

test("die Champions League kennt 36 Teams mit eindeutigen ids, darunter Bayern und Arsenal", () => {
  expect(TEAMS_CHAMPIONS_LEAGUE).toHaveLength(36);
  expect(new Set(TEAMS_CHAMPIONS_LEAGUE.map((t) => t.espn)).size).toBe(36);
  expect(new Set(TEAMS_CHAMPIONS_LEAGUE.map((t) => t.footballData)).size).toBe(
    36,
  );
  expect(TEAMS_CHAMPIONS_LEAGUE).toContainEqual({
    espn: "132",
    footballData: 5,
    name: "Bayern",
  });
  expect(TEAMS_CHAMPIONS_LEAGUE).toContainEqual({
    espn: "359",
    footballData: 57,
    name: "Arsenal",
  });
});

test("die NFL steht nach der Champions League im Reiter Sport, Mein Team sind die Seahawks", () => {
  const ids = KACHELN.map((kachel) => kachel.id);
  expect(ids.indexOf("nfl")).toBe(ids.indexOf("champions-league") + 1);
  const nfl = KACHELN.find((kachel) => kachel.id === "nfl");
  expect(nfl).toMatchObject({
    art: "nfl",
    gruppe: "Sport",
    meinTeam: ["26"],
    division: "NFC West",
    conference: "National Football Conference",
    aussehen: { kuerzel: "NFL" },
  });
});

test("jeder Pokal steht hinter der Liga seines Landes", () => {
  const ids = KACHELN.map((kachel) => kachel.id);
  expect(ids.slice(0, 5)).toEqual([
    "bundesliga",
    "dfb-pokal",
    "premier-league",
    "fa-cup",
    "champions-league",
  ]);
  expect(KACHELN[1]).toEqual(DFB);
  expect(KACHELN[3]).toEqual(FA);
});

test("die Formel 1 steht nach der NFL im Reiter Sport, ohne Mein Team", () => {
  const ids = KACHELN.map((kachel) => kachel.id);
  expect(ids.indexOf("formel-1")).toBe(ids.indexOf("nfl") + 1);
  expect(KACHELN.find((kachel) => kachel.id === "formel-1")).toEqual({
    id: "formel-1",
    art: "formel-1",
    titel: "Formel 1",
    aussehen: { farbe: "#0E8F82", kuerzel: "F1" },
    gruppe: "Sport",
  });
});

// Wächter für drei Grenzen aus dem Review von PR #95. Der Code der Reiter und der Übersicht verlässt sich darauf.
// Wird einer dieser Tests rot, zuerst entscheiden, wie sich die Oberfläche verhalten soll, dann den Code anpassen.
// Diese Arten liefern Einträge unter „Jetzt live“: mit dem switch in uebersicht() (lib/kacheln/uebersicht.ts) abgleichen.
// Der Typ macht Tippfehler und umbenannte Arten zum Fehler in npm run typecheck.
const LIVE_ARTEN: readonly KachelEinstellung["art"][] = [
  "fussball",
  "nfl",
  "pokal",
  "formel-1",
];

test("jede Kachel ohne Gruppe hat einen eigenen Reiter, keiner heißt wie Heute oder eine Gruppe", () => {
  const gruppen = new Set(
    KACHELN.flatMap((k) => (k.gruppe != null ? [k.gruppe] : [])),
  );
  const ohneGruppe = KACHELN.filter((k) => k.gruppe == null).map(
    (k) => k.titel,
  );
  expect(new Set(ohneGruppe).size).toBe(ohneGruppe.length);
  expect([...gruppen, ...ohneGruppe]).not.toContain(HEUTE);
  for (const titel of ohneGruppe) expect(gruppen).not.toContain(titel);
});

// Der Link „Alles im Reiter …“ führt zu live[0].reiter (lib/kacheln/heute.tsx).
test("Live kommt aus genau einem Reiter, denn „Alles im Reiter …“ führt nur zu einem", () => {
  const reiter = KACHELN.filter((k) => LIVE_ARTEN.includes(k.art)).map(
    reiterVon,
  );
  expect(new Set(reiter).size).toBeLessThanOrEqual(1);
});

test("Live und Neu stehen nie im selben Reiter, denn die Zahl der neuen Meldungen verdeckt den Live-Punkt", () => {
  const live = KACHELN.filter((k) => LIVE_ARTEN.includes(k.art)).map(reiterVon);
  const neu = KACHELN.filter((k) => k.art === "ki-news").map(reiterVon);
  for (const reiter of neu) expect(live).not.toContain(reiter);
});
