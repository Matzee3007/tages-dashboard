import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import {
  sortierePartien,
  tabellenAusschnitt,
} from "@/lib/kacheln/fussball/spieltag";
import { NflAnsicht } from "@/lib/kacheln/nfl/ansicht";
import { leseTabellen, leseWoche } from "@/lib/kacheln/nfl/espn";
import type { NflDaten } from "@/lib/kacheln/nfl/typen";
import tabelle from "@/__tests__/fixtures/nfl-tabelle.json";
import woche from "@/__tests__/fixtures/nfl-woche.json";

afterEach(cleanup);

// Di 24.11., 3 Uhr deutscher Zeit: Im Detail steht zunächst der Dienstag (ADR 0015).
const DIENSTAG = new Date("2026-11-24T02:00:00Z");

const ZONEN = [
  { von: 1, bis: 4, name: "Division-Sieger", farbe: "#4C8DF6" },
  { von: 5, bis: 7, name: "Wildcard", farbe: "#22B8CF" },
];

function daten(meinTeam: string[], mitTabelle = true): NflDaten {
  const { partien, spielfrei } = leseWoche(
    woche,
    new Date("2026-11-24T02:00:00Z"),
  );
  const { division, conference } = leseTabellen(
    tabelle,
    "NFC West",
    "National Football Conference",
  );
  return {
    art: "nfl",
    titel: "Woche 11",
    tage: ["2026-11-20", "2026-11-22", "2026-11-23", "2026-11-24"],
    partien: sortierePartien(partien, meinTeam),
    spielfrei,
    offen: 0,
    divisionName: "NFC West",
    division: mitTabelle ? division : null,
    conference: mitTabelle ? tabellenAusschnitt(conference, ["26"]) : null,
    meinTeam,
    zonen: ZONEN,
  };
}

test("Überschrift mit Woche und Tagen, Partien unter dem deutschen Tag", () => {
  render(<NflAnsicht daten={daten(["26"])} jetzt={DIENSTAG} />);
  expect(
    screen.getByRole("heading", {
      name: "Woche 11 · Fr 20. – Di 24. November",
    }),
  ).toBeDefined();
  const dienstag = screen.getByRole("group", {
    name: "Dienstag, 24. November",
  });
  const live = within(dienstag).getByTestId(
    `partie-${woche.events.at(-1)!.id}`,
  );
  expect(within(live).getByText("Q3 8:42")).toBeDefined();
});

test("spielfreie Teams am Ende, ist Mein Team spielfrei, steht die Zeile oben und hervorgehoben", () => {
  const { container, rerender } = render(
    <NflAnsicht daten={daten([])} jetzt={DIENSTAG} />,
  );
  let zeile = screen.getByText(/^Spielfrei:/);
  expect(zeile.textContent).toBe(
    "Spielfrei: Falcons, Browns, Packers, Rams, Patriots, Seahawks",
  );
  expect(zeile.closest("[data-mein-team]")).toBeNull();
  const gruppen = container.querySelectorAll('[role="group"]');
  expect(
    zeile.compareDocumentPosition(gruppen[gruppen.length - 1]) &
      Node.DOCUMENT_POSITION_PRECEDING,
  ).toBeTruthy();

  rerender(<NflAnsicht daten={daten(["26"])} jetzt={DIENSTAG} />);
  zeile = screen.getByText(/^Spielfrei:/);
  expect(zeile.closest("[data-mein-team]")).not.toBeNull();
  expect(
    zeile.compareDocumentPosition(container.querySelector('[role="group"]')!) &
      Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
});

test("Tabelle der Division mit Bilanz und Seed, darunter die Conference mit Linie nach Seed 7 und Legende", () => {
  render(<NflAnsicht daten={daten(["26"])} jetzt={DIENSTAG} />);
  const division = screen.getByRole("table", { name: "NFC West" });
  const zeilen = within(division).getAllByRole("row").slice(1);
  expect(zeilen).toHaveLength(4);
  expect(zeilen[1].textContent).toContain("Seahawks");
  expect(zeilen[1].textContent).toContain("6–4");
  expect(zeilen[1].getAttribute("data-mein-team")).toBe("true");

  const conference = screen.getByRole("table", { name: "NFC" });
  const seed7 = within(conference)
    .getAllByRole("row")
    .find((zeile) => zeile.getAttribute("data-seed") === "7");
  expect(seed7?.getAttribute("data-linie")).toBe("true");
  const legende = screen.getByRole("list", { name: "Zonen" });
  expect(legende.textContent).toContain("Division-Sieger");
  expect(legende.textContent).toContain("Wildcard");
});

test("ohne Tabelle steht ein Hinweis", () => {
  render(<NflAnsicht daten={daten(["26"], false)} jetzt={DIENSTAG} />);
  expect(screen.getByText("Tabelle gerade nicht erreichbar")).toBeDefined();
  expect(screen.queryByRole("table")).toBeNull();
});

test("ein Spiel nach Mitternacht steht unter dem deutschen Tag mit deutscher Uhrzeit", () => {
  const basis = daten(["26"]);
  const nacht = {
    ...basis.partien[0],
    id: "mnf",
    anstoss: "2026-12-01T01:15Z",
    status: "vorher" as const,
    minute: null,
    heim: { ...basis.partien[0].heim, tore: null },
    gast: { ...basis.partien[0].gast, tore: null },
  };
  render(
    <NflAnsicht daten={{ ...basis, partien: [...basis.partien, nacht] }} />,
  );
  // Eine Partie läuft am 24.11., deshalb steht dieser Tag vorn: erst die ganze Woche öffnen.
  fireEvent.click(screen.getByRole("button", { name: /Ganze Woche/ }));
  const dienstag = screen.getByRole("group", { name: "Dienstag, 1. Dezember" });
  expect(
    within(within(dienstag).getByTestId("partie-mnf")).getByTestId("feld")
      .textContent,
  ).toBe("02:15");
});

test("Linien nur nach Seed 7 der Conference, nicht in der Division", () => {
  render(<NflAnsicht daten={daten(["26"])} jetzt={DIENSTAG} />);
  const division = screen.getByRole("table", { name: "NFC West" });
  expect(division.querySelectorAll("[data-linie]")).toHaveLength(0);
  const conference = screen.getByRole("table", { name: "NFC" });
  expect(
    [...conference.querySelectorAll("[data-linie]")].map((zeile) =>
      zeile.getAttribute("data-seed"),
    ),
  ).toEqual(["7"]);
});

test("zunächst nur der Tag von heute, „Ganze Woche“ zeigt alle Tage", () => {
  render(<NflAnsicht daten={daten(["26"])} jetzt={DIENSTAG} />);
  expect(screen.getAllByRole("group")).toHaveLength(1);
  fireEvent.click(screen.getByRole("button", { name: /Ganze Woche \(13\)/ }));
  expect(
    screen.getAllByRole("group").map((g) => g.getAttribute("aria-label")),
  ).toEqual([
    "Freitag, 20. November",
    "Sonntag, 22. November",
    "Montag, 23. November",
    "Dienstag, 24. November",
  ]);
});

test("die NFC zeigt zuerst Seed 1 und die Seahawks mit Nachbarn, „Mehr Plätze“ den ganzen Ausschnitt", () => {
  render(<NflAnsicht daten={daten(["26"])} jetzt={DIENSTAG} />);
  const seeds = () =>
    within(screen.getByRole("table", { name: "NFC" }))
      .getAllByRole("row")
      .map((zeile) => zeile.getAttribute("data-seed"))
      .filter(Boolean);
  expect(seeds()).toEqual(["1", "7", "8", "9"]);
  fireEvent.click(screen.getByRole("button", { name: /Mehr Plätze/ }));
  expect(seeds()).toEqual(["1", "6", "7", "8", "9", "10"]);
});

test("Scoring-Plays erscheinen nach einem Tipp aufs Ergebnis unter dem Team", () => {
  const basis = daten(["26"]);
  const live = basis.partien.find((p) => p.status === "laeuft")!;
  const mitPlays = {
    ...live,
    tore: [{ text: "Q2 1:55 TD Higgins 31 Yd pass", seite: "gast" as const }],
  };
  render(
    <NflAnsicht
      daten={{
        ...basis,
        partien: basis.partien.map((p) => (p.id === live.id ? mitPlays : p)),
      }}
      jetzt={DIENSTAG}
    />,
  );
  const zeile = screen.getByTestId(`partie-${live.id}`);
  expect(within(zeile).queryByText("Q2 1:55 TD Higgins 31 Yd pass")).toBeNull();
  fireEvent.click(within(zeile).getByTestId("feld"));
  const gast = zeile.querySelector('[data-seite="gast"]') as HTMLElement;
  expect(within(gast).getByText("Q2 1:55 TD Higgins 31 Yd pass")).toBeDefined();
});

test.each([
  [6, "6 Partien stehen noch nicht fest"],
  [1, "1 Partie steht noch nicht fest"],
])("Playoffs: %i offene Partien stehen als Satz da", (offen, satz) => {
  render(
    <NflAnsicht
      daten={{
        ...daten(["26"]),
        titel: "Wild Card",
        tage: ["2027-01-16", "2027-01-17", "2027-01-18"],
        partien: [],
        spielfrei: [],
        offen,
      }}
    />,
  );
  expect(
    screen.getByRole("heading", { name: "Wild Card · Sa 16. – Mo 18. Januar" }),
  ).toBeDefined();
  expect(screen.getByText(satz)).toBeDefined();
});

test("ohne offene Partien kein Satz", () => {
  render(<NflAnsicht daten={daten(["26"])} jetzt={DIENSTAG} />);
  expect(screen.queryByText(/noch nicht fest/)).toBeNull();
});

test("Steht nur der Tag fest, zeigt die Partie „offen“ statt der Uhrzeit", () => {
  const team = { logo: null, tore: null };
  render(
    <NflAnsicht
      daten={{
        ...daten(["26"]),
        spielfrei: [],
        partien: [
          {
            id: "w18",
            anstoss: "2027-01-10T05:00Z",
            zeitOffen: true,
            status: "vorher",
            minute: null,
            heim: { ...team, id: "14", name: "Rams" },
            gast: { ...team, id: "26", name: "Seahawks" },
            tore: [],
          },
        ],
      }}
      jetzt={new Date("2027-01-08T12:00:00Z")}
    />,
  );
  const tag = screen.getByRole("group", { name: "Sonntag, 10. Januar" });
  expect(within(tag).getByTestId("feld").textContent).toBe("offen");
});

test("Der Knopf zum Aufklappen heißt in den Playoffs „Ganze Runde“", () => {
  const { rerender } = render(
    <NflAnsicht daten={daten(["26"])} jetzt={DIENSTAG} />,
  );
  expect(screen.getByRole("button", { name: /^Ganze Woche/ })).toBeDefined();
  rerender(
    <NflAnsicht
      daten={{ ...daten(["26"]), playoffs: true }}
      jetzt={DIENSTAG}
    />,
  );
  expect(screen.getByRole("button", { name: /^Ganze Runde/ })).toBeDefined();
});
