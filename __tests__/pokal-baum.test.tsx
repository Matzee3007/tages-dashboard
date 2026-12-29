import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import dfb from "@/__tests__/fixtures/pokal-dfb.json";
import fa from "@/__tests__/fixtures/pokal-fa.json";
import { DFB, FA, rohePartie } from "@/__tests__/pokal-beispiel";
import { PokalAnsicht } from "@/lib/kacheln/pokal/ansicht";
import { leseRunden, waehleRunde } from "@/lib/kacheln/pokal/runden";
import type { PokalDaten } from "@/lib/kacheln/pokal/typen";

afterEach(cleanup);

const JETZT = new Date("2026-12-29T12:00:00Z");

function zeige(einstellung: typeof FA, antworten: unknown[]) {
  const runden = leseRunden(antworten, 2026, einstellung, JETZT);
  const daten: PokalDaten = {
    art: "pokal",
    titel: waehleRunde(runden, JETZT).name,
    tage: [],
    partien: [],
    runden,
    stricheAb: einstellung.stricheAb,
    meinTeam: einstellung.meinTeam,
  };
  render(<PokalAnsicht daten={daten} jetzt={JETZT} />);
}

test("der Baum zeigt Teams, Termine, n. V. und offene Plätze", () => {
  zeige(DFB, [dfb["2026"], dfb["2027"]]);
  expect(screen.getByRole("heading", { name: "Turnierbaum" })).toBeDefined();
  expect(screen.getAllByText("wird ausgelost")).toHaveLength(3);

  const achtel = screen.getByRole("list", { name: "Achtelfinale" });
  const partien = within(achtel).getAllByRole("listitem");
  expect(partien).toHaveLength(8);
  expect(partien[7].textContent).toBe("Leverkusen4Leipzig5n. V.");

  const viertel = screen.getByRole("list", { name: "Viertelfinale" });
  expect(within(viertel).getAllByRole("listitem")[1].textContent).toBe(
    "AugsburgBayernMi 3. Februar, 20:45",
  );
});

test("Verlierer sind gedämpft, Mein Team steht im Akzent", () => {
  zeige(DFB, [dfb["2026"], dfb["2027"]]);
  const achtel = within(screen.getByRole("list", { name: "Achtelfinale" }));
  const zeile = (name: string) =>
    achtel.getByText(name).closest("[data-verlierer]");
  expect(zeile("Leverkusen")).not.toBeNull();
  expect(zeile("Leipzig")).toBeNull();
  expect(achtel.getByText("Bayern").className).toContain("text-akzent");
});

test("vor dem Achtelfinale steht ein Strich je Partie, Mein Team im Akzent", () => {
  zeige(FA, [fa["2026"], fa["2027"]]);
  const runden = screen.getAllByRole("listitem", { name: /Partie/ });
  expect(runden.map((runde) => runde.getAttribute("aria-label"))).toEqual([
    "3. Runde, 32 Partien",
    "4. Runde, 16 Partien",
    "5. Runde, 8 Partien",
    "Viertelfinale, 4 Partien",
    "Halbfinale, 2 Partien",
    "Finale, 1 Partie",
  ]);
  expect(
    runden.map((runde) => within(runde).getAllByTestId("strich").length),
  ).toEqual([32, 16, 8, 4, 2, 1]);
  expect(
    screen.getAllByTestId("strich").filter((strich) => strich.dataset.meinTeam),
  ).toHaveLength(1);
  expect(screen.queryByText("wird ausgelost")).toBeNull();
});

test("mit der Auslosung der 5. Runde bekommt der FA Cup den Baum mit Namen", () => {
  const fuenfte = Array.from({ length: 8 }, (_, i) =>
    rohePartie(
      `r5-${i}`,
      "2027-03-06T15:00Z",
      "fifth-round",
      [`${9000 + i}`, `Heim ${i}`],
      [`${9100 + i}`, `Gast ${i}`],
    ),
  );
  zeige(FA, [fa["2026"], fa["2027"], { events: fuenfte }]);
  expect(
    within(screen.getByRole("list", { name: "5. Runde" })).getAllByRole(
      "listitem",
    ),
  ).toHaveLength(8);
  expect(screen.queryAllByTestId("strich")).toHaveLength(0);
});
