import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import dfb from "@/__tests__/fixtures/pokal-dfb.json";
import fa from "@/__tests__/fixtures/pokal-fa.json";
import { DFB, FA } from "@/__tests__/pokal-beispiel";
import { Heute } from "@/lib/kacheln/heute";
import { PokalAnsicht } from "@/lib/kacheln/pokal/ansicht";
import { leseRunden, tageVon, waehleRunde } from "@/lib/kacheln/pokal/runden";
import type { PokalDaten } from "@/lib/kacheln/pokal/typen";
import type { KachelAnzeige } from "@/lib/kacheln/typen";
import { uebersicht } from "@/lib/kacheln/uebersicht";

afterEach(cleanup);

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

const partien = () => screen.queryAllByTestId(/^partie-/);

test("Überschrift mit Runde, Tagen und Zahl der Partien", () => {
  render(<PokalAnsicht daten={FA_DATEN} jetzt={JETZT} />);
  const kopf = screen.getByRole("heading", { name: /3\. Runde/ });
  expect(kopf.textContent).toBe("3. Runde · Fr 8. – Mo 11. Januar32 Partien");
});

test("eine große Runde hat je Tag einen Knopf, offen ist der Tag von Mein Team", () => {
  render(<PokalAnsicht daten={FA_DATEN} jetzt={JETZT} />);
  expect(
    [
      "Freitag, 8. Januar 4 Partien",
      "Samstag, 9. Januar 19 Partien",
      "Sonntag, 10. Januar 8 Partien",
      "Montag, 11. Januar 1 Partie",
    ].map((name) =>
      screen.getByRole("button", { name }).getAttribute("aria-expanded"),
    ),
  ).toEqual(["true", "false", "false", "false"]);
  expect(partien()).toHaveLength(4);

  fireEvent.click(screen.getByRole("button", { name: /9\. Januar/ }));
  expect(
    within(
      screen.getByRole("group", { name: "Samstag, 9. Januar" }),
    ).getAllByTestId(/^partie-/),
  ).toHaveLength(19);
});

test("läuft eine Partie, ist ihr Tag offen", () => {
  const live = FA_DATEN.partien.map((partie) =>
    partie.heim.name === "Chelsea"
      ? { ...partie, status: "laeuft" as const }
      : partie,
  );
  render(<PokalAnsicht daten={{ ...FA_DATEN, partien: live }} jetzt={JETZT} />);
  expect(
    screen
      .getByRole("button", { name: /10\. Januar/ })
      .getAttribute("aria-expanded"),
  ).toBe("true");
});

test("eine Runde mit höchstens 8 Partien ist ganz offen, ohne Knöpfe je Tag", () => {
  render(<PokalAnsicht daten={DFB_DATEN} jetzt={JETZT} />);
  expect(partien()).toHaveLength(4);
  expect(screen.queryByRole("button", { name: /Februar/ })).toBeNull();
});

test("vor der ersten Auslosung steht ein Satz statt einer leeren Fläche", () => {
  render(
    <PokalAnsicht
      daten={{ ...DFB_DATEN, titel: "1. Runde", tage: [], partien: [] }}
      jetzt={JETZT}
    />,
  );
  expect(screen.getByText("Noch nicht ausgelost")).toBeDefined();
});

test("ohne Mein Team in der Runde ist der nächste Tag mit Partien offen", () => {
  const ohneArsenal = FA_DATEN.partien.filter((p) => p.gast.id !== "359");
  render(
    <PokalAnsicht
      daten={{ ...FA_DATEN, partien: ohneArsenal }}
      jetzt={new Date("2027-01-10T09:00:00Z")}
    />,
  );
  expect(
    screen
      .getAllByRole("button", { name: /Januar/ })
      .map((knopf) => knopf.getAttribute("aria-expanded")),
  ).toEqual(["false", "false", "true", "false"]);
});

function zeigeHeute(daten: PokalDaten, jetzt: Date) {
  const kachel: KachelAnzeige = {
    id: "fa-cup",
    titel: "FA Cup",
    aussehen: { farbe: "#000" },
    gruppe: "Sport",
    daten,
    stand: null,
    fehler: false,
  };
  render(
    <Heute
      uebersicht={uebersicht([kachel], jetzt)}
      jetzt={jetzt}
      waehle={() => {}}
      markiere={() => {}}
    />,
  );
}

test("ist Mein Team ausgeschieden, steht in „Heute“ keine leere Zeile", () => {
  const partien = FA_DATEN.partien.filter((p) => p.gast.id !== "359");
  zeigeHeute({ ...FA_DATEN, partien }, JETZT);
  expect(screen.queryAllByRole("button")).toHaveLength(0);
  expect(screen.queryAllByRole("region")).toHaveLength(0);
});

test("„Zuletzt“ in „Heute“ nennt das Elfmeterschießen statt nur Ende", () => {
  const partien = FA_DATEN.partien.map((partie) =>
    partie.gast.id === "359"
      ? {
          ...partie,
          status: "vorbei" as const,
          heim: { ...partie.heim, tore: 1 },
          gast: { ...partie.gast, tore: 1 },
          zusatz: "3:4 i. E.",
        }
      : partie,
  );
  zeigeHeute({ ...FA_DATEN, partien }, new Date("2027-01-09T09:00:00Z"));
  const zuletzt = screen.getByRole("region", { name: "Zuletzt" });
  expect(zuletzt.textContent).toContain("Bradford 1:1 Arsenal");
  expect(zuletzt.textContent).toContain("3:4 i. E.");
});
