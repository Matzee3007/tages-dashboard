// @vitest-environment node
import { beforeEach, expect, test, vi } from "vitest";
import { revalidateTag } from "next/cache";
import { GET, POST } from "@/app/api/kacheln/route";
import { ladeFussball } from "@/lib/kacheln/fussball/laden";
import { ladeKiNews } from "@/lib/kacheln/ki-news/laden";
import { ladeNfl } from "@/lib/kacheln/nfl/laden";
import { ladePokal } from "@/lib/kacheln/pokal/laden";
import { ladeFormel1 } from "@/lib/kacheln/formel-1/laden";

vi.mock("next/server", () => ({ connection: vi.fn(async () => {}) }));
vi.mock("next/cache", () => ({ revalidateTag: vi.fn() }));
vi.mock("@/lib/kacheln/ki-news/laden", () => ({ ladeKiNews: vi.fn() }));
vi.mock("@/lib/kacheln/fussball/laden", () => ({ ladeFussball: vi.fn() }));
vi.mock("@/lib/kacheln/nfl/laden", () => ({ ladeNfl: vi.fn() }));
vi.mock("@/lib/kacheln/pokal/laden", () => ({ ladePokal: vi.fn() }));
vi.mock("@/lib/kacheln/formel-1/laden", () => ({ ladeFormel1: vi.fn() }));

beforeEach(() => {
  vi.mocked(revalidateTag).mockReset();
  vi.mocked(ladeKiNews).mockReset();
  vi.mocked(ladeKiNews).mockResolvedValue([]);
  vi.mocked(ladeFormel1).mockReset();
  vi.mocked(ladeFormel1).mockResolvedValue({
    art: "formel-1",
    rennen: {
      saison: 2026,
      runde: 22,
      name: "Großer Preis von Katar",
      ort: "Lusail",
      sessions: [],
    },
    letzteRunde: 23,
    winterpause: false,
    ergebnis: null,
    fahrer: null,
    teams: null,
    wertungNachRunde: null,
    saisonstart: null,
  });
  vi.mocked(ladeNfl).mockReset();
  vi.mocked(ladeNfl).mockResolvedValue({
    art: "nfl",
    titel: "Woche 11",
    tage: [],
    partien: [],
    spielfrei: [],
    offen: 0,
    divisionName: "NFC West",
    division: null,
    conference: null,
    meinTeam: [],
    zonen: [],
  });
  vi.mocked(ladePokal).mockReset();
  vi.mocked(ladePokal).mockResolvedValue({
    art: "pokal",
    titel: "Viertelfinale",
    tage: [],
    partien: [],
    runden: [],
    stricheAb: "first-round",
    meinTeam: [],
  });
  vi.mocked(ladeFussball).mockReset();
  vi.mocked(ladeFussball).mockResolvedValue({
    art: "fussball",
    titel: null,
    tage: [],
    partien: [],
    tabelle: [],
    meinTeam: [],
    zonen: [],
  });
});

test("liefert die Kacheln und verbietet das Zwischenspeichern", async () => {
  const antwort = await GET();

  expect(antwort.status).toBe(200);
  expect(antwort.headers.get("Cache-Control")).toBe("no-store");
  const daten = await antwort.json();
  expect(daten.kacheln.map((k: { id: string }) => k.id)).toEqual([
    "bundesliga",
    "dfb-pokal",
    "premier-league",
    "fa-cup",
    "champions-league",
    "nfl",
    "formel-1",
    "ki-news",
  ]);
  expect(
    daten.kacheln.every((k: { status: string }) => k.status === "ok"),
  ).toBe(true);
});

test("eine fehlerhafte Kachel ändert den Status der Antwort nicht", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.mocked(ladeKiNews).mockRejectedValue(new Error("Testfehler"));

  const antwort = await GET();

  expect(antwort.status).toBe(200);
  const daten = await antwort.json();
  expect(daten.kacheln[7]).toMatchObject({ id: "ki-news", status: "fehler" });
  expect(daten.kacheln[0]).toMatchObject({ id: "bundesliga", status: "ok" });
});

test("POST mit frisch leert den Speicher der Kachel vor dem Laden", async () => {
  vi.mocked(ladeKiNews).mockImplementation(async () => {
    expect(revalidateTag).toHaveBeenCalledWith("ki-news", { expire: 0 });
    return [];
  });

  const antwort = await POST(
    new Request("http://localhost/api/kacheln?frisch=ki-news", {
      method: "POST",
    }),
  );

  expect(antwort.status).toBe(200);
  expect(antwort.headers.get("Cache-Control")).toBe("no-store");
  const daten = await antwort.json();
  expect(daten.kacheln[7]).toMatchObject({ id: "ki-news", status: "ok" });
  expect(ladeKiNews).toHaveBeenCalledTimes(1);
  expect(ladeKiNews).toHaveBeenCalledWith(
    expect.anything(),
    expect.any(Date),
    "ki-news",
  );
});

test.each(["", "?frisch=unbekannt"])(
  "POST ohne bekannte Kachel (%s) leert nichts und meldet 400",
  async (suche) => {
    const antwort = await POST(
      new Request(`http://localhost/api/kacheln${suche}`, { method: "POST" }),
    );

    expect(antwort.status).toBe(400);
    expect(revalidateTag).not.toHaveBeenCalled();
    expect(ladeKiNews).not.toHaveBeenCalled();
  },
);
