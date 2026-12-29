import { expect, test } from "vitest";
import dfb from "@/__tests__/fixtures/pokal-dfb.json";
import fa from "@/__tests__/fixtures/pokal-fa.json";
import { DFB, FA } from "@/__tests__/pokal-beispiel";
import type { Partie } from "@/lib/kacheln/fussball/typen";
import { kurzzeile, startWettbewerb } from "@/lib/kacheln/kurzzeile";
import { pokalKurz } from "@/lib/kacheln/pokal/kurz";
import { leseRunden, tageVon, waehleRunde } from "@/lib/kacheln/pokal/runden";
import type { PokalDaten } from "@/lib/kacheln/pokal/typen";
import type { KachelAnzeige } from "@/lib/kacheln/typen";
import { uebersicht } from "@/lib/kacheln/uebersicht";

const JETZT = new Date("2026-12-29T12:00:00Z");

function datenVon(einstellung: typeof FA, antworten: unknown[]): PokalDaten {
  const runden = leseRunden(antworten, 2026, einstellung, JETZT);
  const runde = waehleRunde(runden, JETZT);
  return {
    art: "pokal",
    titel: runde.name,
    tage: tageVon(runde),
    partien: runde.gespielt,
    runden,
    stricheAb: einstellung.stricheAb,
    meinTeam: einstellung.meinTeam,
  };
}
const FA_DATEN = datenVon(FA, [fa["2026"], fa["2027"]]);
const DFB_DATEN = datenVon(DFB, [dfb["2026"], dfb["2027"]]);

const kachel = (id: string, daten: KachelAnzeige["daten"]): KachelAnzeige => ({
  id,
  titel: id,
  aussehen: { farbe: "#000" },
  gruppe: "Sport",
  daten,
  stand: null,
  fehler: false,
});

test("„Jetzt live“ bekommt aus einem Pokal nur die Partie von Mein Team", () => {
  const partien = FA_DATEN.partien.map((partie): Partie => ({
    ...partie,
    status: "laeuft",
  }));
  const { live } = pokalKurz({ ...FA_DATEN, partien });
  expect(live.map((partie) => partie.gast.name)).toEqual(["Arsenal"]);
});

test("Mein Team hat seine Partie, aber keinen Tabellenplatz", () => {
  expect(pokalKurz(FA_DATEN).meinTeam).toMatchObject([
    {
      id: "359",
      name: "Arsenal",
      platz: null,
      partie: { anstoss: "2027-01-08T19:45Z" },
    },
  ]);
});

test("ist Mein Team ausgeschieden, fehlt nur seine Partie", () => {
  const partien = FA_DATEN.partien.filter((p) => p.gast.id !== "359");
  expect(pokalKurz({ ...FA_DATEN, partien }).meinTeam).toMatchObject([
    { id: "359", partie: null, letzte: null, platz: null },
  ]);
});

test("Bayern aus Liga und Pokal ist ein Eintrag mit zwei Wettbewerben", () => {
  const liga = kachel("bundesliga", {
    art: "fussball",
    titel: null,
    tage: [],
    partien: [],
    tabelle: [
      {
        platz: 1,
        id: "132",
        name: "Bayern",
        logo: null,
        spiele: 1,
        differenz: 1,
        punkte: 3,
      },
    ],
    meinTeam: ["132"],
    zonen: [],
  });
  const { meinTeam } = uebersicht(
    [liga, kachel("dfb-pokal", DFB_DATEN)],
    JETZT,
  );
  expect(meinTeam).toHaveLength(1);
  expect(meinTeam[0].wettbewerbe.map((w) => w.kachelId)).toEqual([
    "bundesliga",
    "dfb-pokal",
  ]);
});

test("die Kurzzeile nennt die nächste Partie von Mein Team", () => {
  expect(kurzzeile(kachel("fa-cup", FA_DATEN))).toEqual({
    text: "Bradford – Arsenal · Fr 8. Januar, 20:45",
    live: false,
  });
});

test("der Reiter Sport öffnet den Pokal, wenn Mein Team dort zuerst spielt", () => {
  const kacheln = [kachel("dfb-pokal", DFB_DATEN), kachel("fa-cup", FA_DATEN)];
  expect(startWettbewerb(kacheln, JETZT)).toBe("fa-cup");
});
