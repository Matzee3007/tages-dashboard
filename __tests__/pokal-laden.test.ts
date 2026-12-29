// @vitest-environment node
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import dfb from "@/__tests__/fixtures/pokal-dfb.json";
import fa from "@/__tests__/fixtures/pokal-fa.json";
import { DFB, FA } from "@/__tests__/pokal-beispiel";
import { ladePokal } from "@/lib/kacheln/pokal/laden";

const adresse = (liga: string, dates: string) =>
  `https://site.api.espn.com/apis/site/v2/sports/soccer/${liga}/scoreboard?dates=${dates}`;

let antworten: Record<string, unknown>;
const abruf = vi.fn(async (url: string, optionen?: RequestInit) => {
  void optionen;
  const json = antworten[url];
  return json ? Response.json(json) : new Response("", { status: 503 });
});

beforeEach(() => {
  abruf.mockClear();
  vi.stubGlobal("fetch", abruf);
  antworten = {
    [adresse("ger.dfb_pokal", "2026&limit=400")]: dfb["2026"],
    [adresse("ger.dfb_pokal", "2027&limit=400")]: dfb["2027"],
    [adresse("eng.fa", "2026&limit=400")]: fa["2026"],
    [adresse("eng.fa", "2027&limit=400")]: fa["2027"],
  };
});
afterEach(() => vi.unstubAllGlobals());

test("lädt das Viertelfinale des DFB-Pokals mit zwei Abrufen", async () => {
  const daten = await ladePokal(DFB, new Date("2026-12-29T12:00:00Z"));
  expect(daten).toMatchObject({
    art: "pokal",
    titel: "Viertelfinale",
    tage: ["2027-02-02", "2027-02-03", "2027-02-09", "2027-02-10"],
    meinTeam: ["132"],
    stricheAb: "first-round",
  });
  expect(daten.partien.map((partie) => partie.heim.name)).toEqual([
    "Frankfurt",
    "Augsburg",
    "Kiel",
    "Darmstadt",
  ]);
  expect(abruf.mock.calls.map(([url]) => url).sort()).toEqual([
    adresse("ger.dfb_pokal", "2026&limit=400"),
    adresse("ger.dfb_pokal", "2027&limit=400"),
  ]);
});

test("im FA Cup stehen alle 32 Partien, Arsenal im eigenen Tag zuerst", async () => {
  const daten = await ladePokal(FA, new Date("2026-12-29T12:00:00Z"));
  expect(daten.titel).toBe("3. Runde");
  expect(daten.partien).toHaveLength(32);
  expect(daten.partien[0].gast.name).toBe("Arsenal");
});

test("läuft eine Partie, kommt ihr Tag frisch und ersetzt den alten Stand", async () => {
  const alt = fa["2027"].events.find((e) =>
    e.competitions[0].competitors.some((c) => c.team.id === "359"),
  )!;
  const live = {
    ...alt,
    status: {
      displayClock: "23'",
      type: { state: "in", name: "STATUS_FIRST_HALF" },
    },
    competitions: [
      {
        competitors: alt.competitions[0].competitors.map((c) => ({
          ...c,
          score: c.team.id === "359" ? "2" : "0",
        })),
      },
    ],
  };
  const tag = adresse("eng.fa", "20270108");
  antworten[tag] = { events: [live] };

  const daten = await ladePokal(FA, new Date("2027-01-08T20:10:00Z"));

  const erwartet = { status: "laeuft", minute: "23'", gast: { tore: 2 } };
  expect(daten.partien.find((p) => p.id === alt.id)).toMatchObject(erwartet);
  const dritte = daten.runden.find((r) => r.slug === "third-round")!;
  expect(dritte.gespielt).toHaveLength(32);
  expect(dritte.gespielt.find((p) => p.id === alt.id)).toMatchObject(erwartet);
  const aufruf = abruf.mock.calls.find(([url]) => url === tag);
  expect(aufruf?.[1]).toMatchObject({ cache: "no-store" });
});

test("fällt ein Jahr aus, scheitert die Kachel statt einen halben Baum zu zeigen", async () => {
  delete antworten[adresse("ger.dfb_pokal", "2026&limit=400")];
  await expect(
    ladePokal(DFB, new Date("2026-12-29T12:00:00Z")),
  ).rejects.toThrow("Status 503");
});
