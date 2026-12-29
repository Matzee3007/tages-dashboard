import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import type { Zone } from "@/lib/einstellungen";
import { FussballAnsicht, Logo } from "@/lib/kacheln/fussball/ansicht";
import type {
  FussballDaten,
  Partie,
  TabellenZeile,
} from "@/lib/kacheln/fussball/typen";

afterEach(cleanup);

function team(id: string, name: string, tore: number | null) {
  return { id, name, logo: `https://a.espncdn.com/${id}.png`, tore };
}

const MAINZ_BAYERN: Partie = {
  id: "1",
  anstoss: "2026-11-07T14:30:00Z",
  status: "vorbei",
  minute: null,
  heim: team("2950", "Mainz", 1),
  gast: team("132", "Bayern", 2),
  tore: [],
};

const KOELN_LEVERKUSEN: Partie = {
  id: "2",
  anstoss: "2026-11-08T14:30:00Z",
  status: "vorbei",
  minute: null,
  heim: team("122", "Köln", 1),
  gast: team("131", "Leverkusen", 2),
  tore: [
    { text: "García 7'", seite: "gast" },
    { text: "Schick 85'", seite: "gast" },
    { text: "El Mala 90+2'", seite: "heim" },
  ],
};

const FREIBURG_UNION: Partie = {
  id: "3",
  anstoss: "2026-11-08T16:30:00Z",
  status: "laeuft",
  minute: "56'",
  heim: team("126", "Freiburg", 0),
  gast: team("598", "Union", 0),
  tore: [],
};

function zeile(platz: number, id: string, name: string): TabellenZeile {
  return { platz, id, name, logo: null, spiele: 9, differenz: 20, punkte: 21 };
}

// Sonntag, 8.11., 18 Uhr: Im Detail steht zunächst nur der Sonntag (ADR 0015).
const SONNTAG = new Date("2026-11-08T17:00:00Z");
const SAMSTAG = new Date("2026-11-07T17:00:00Z");

const DATEN: FussballDaten = {
  art: "fussball",
  titel: "9. Spieltag",
  tage: ["2026-11-06", "2026-11-07", "2026-11-08"],
  partien: [MAINZ_BAYERN, KOELN_LEVERKUSEN, FREIBURG_UNION],
  tabelle: [zeile(1, "132", "Bayern"), null, zeile(4, "126", "Freiburg")],
  meinTeam: ["132"],
  zonen: [],
};

test("Überschrift mit Nummer und Tagen", () => {
  const { rerender } = render(<FussballAnsicht daten={DATEN} />);
  expect(
    screen.getByRole("heading", {
      name: "9. Spieltag · Fr 6. – So 8. November",
    }),
  ).toBeDefined();

  rerender(<FussballAnsicht daten={{ ...DATEN, titel: null }} />);
  expect(
    screen.getByRole("heading", { name: "Fr 6. – So 8. November" }),
  ).toBeDefined();
});

test("eine beendete Partie zeigt Ende, Teams und Ergebnis im Feld", () => {
  render(<FussballAnsicht daten={DATEN} jetzt={SAMSTAG} />);
  // Freiburg – Union läuft am Sonntag, deshalb steht der Sonntag vorn: erst den ganzen Spieltag öffnen.
  fireEvent.click(screen.getByRole("button", { name: /Ganzer Spieltag/ }));
  const partie = screen.getByTestId("partie-1");
  expect(partie.textContent).toContain("Ende");
  expect(partie.textContent).toContain("Mainz");
  expect(partie.textContent).toContain("Bayern");
  expect(within(partie).getByTestId("feld").textContent).toBe("1 – 2");
});

test("nach Verlängerung steht n. V. statt Ende unter dem Ergebnis", () => {
  const verlaengert: Partie = { ...MAINZ_BAYERN, zusatz: "n. V." };
  render(<FussballAnsicht daten={{ ...DATEN, partien: [verlaengert] }} />);
  const partie = screen.getByTestId("partie-1");
  expect(partie.textContent).toContain("n. V.");
  expect(partie.textContent).not.toContain("Ende");
});

test("eine offene Partie zeigt die Anstoßzeit im Feld", () => {
  const offen: Partie = {
    ...MAINZ_BAYERN,
    id: "8",
    status: "vorher",
    heim: team("2950", "Mainz", null),
    gast: team("132", "Bayern", null),
  };
  render(<FussballAnsicht daten={{ ...DATEN, partien: [offen] }} />);
  expect(screen.getByTestId("feld").textContent).toBe("15:30");
});

test("zunächst nur der Tag von heute, „Ganzer Spieltag“ zeigt alle Tage", () => {
  render(<FussballAnsicht daten={DATEN} jetzt={SONNTAG} />);
  expect(
    screen.getAllByRole("group").map((tag) => tag.getAttribute("aria-label")),
  ).toEqual(["Sonntag, 8. November"]);
  expect(screen.queryByTestId("partie-1")).toBeNull();

  fireEvent.click(
    screen.getByRole("button", { name: /Ganzer Spieltag \(3\)/ }),
  );
  const tage = screen.getAllByRole("group");
  expect(tage.map((tag) => tag.getAttribute("aria-label"))).toEqual([
    "Samstag, 7. November",
    "Sonntag, 8. November",
  ]);
  expect(within(tage[0]).getByTestId("partie-1")).toBeDefined();
  expect(within(tage[1]).getByTestId("partie-2")).toBeDefined();
  expect(within(tage[1]).getByTestId("partie-3")).toBeDefined();
});

test("laufende Partie zeigt die Minute", () => {
  render(<FussballAnsicht daten={DATEN} jetzt={SONNTAG} />);
  const partie = screen.getByTestId("partie-3");
  expect(partie.textContent).toContain("56'");
  expect(partie.querySelector('[aria-label="live"]')).not.toBeNull();
});

test("ein Tipp aufs Ergebnis zeigt die Tore unter ihrem Team", () => {
  render(<FussballAnsicht daten={DATEN} jetzt={SONNTAG} />);
  const partie = screen.getByTestId("partie-2");
  expect(partie.querySelector('[data-seite="heim"]')).toBeNull();
  fireEvent.click(within(partie).getByTestId("feld"));
  const heim = partie.querySelector('[data-seite="heim"]')!;
  const gast = partie.querySelector('[data-seite="gast"]')!;
  expect(
    within(heim as HTMLElement)
      .getAllByRole("listitem")
      .map((t) => t.textContent),
  ).toEqual(["El Mala 90+2'"]);
  expect(
    within(gast as HTMLElement)
      .getAllByRole("listitem")
      .map((t) => t.textContent),
  ).toEqual(["García 7'", "Schick 85'"]);
});

test("Mein Team ist markiert", () => {
  render(<FussballAnsicht daten={DATEN} jetzt={SONNTAG} />);
  fireEvent.click(screen.getByRole("button", { name: /Ganzer Spieltag/ }));
  expect(screen.getByTestId("partie-1").hasAttribute("data-mein-team")).toBe(
    true,
  );
  expect(screen.getByTestId("partie-2").hasAttribute("data-mein-team")).toBe(
    false,
  );
  const bayernZeile = screen.getByRole("row", { name: /Bayern/ });
  expect(bayernZeile.hasAttribute("data-mein-team")).toBe(true);
});

const CL = { name: "Champions League", farbe: "#4C8DF6" };
const ZONEN_BL: Zone[] = [
  { von: 1, bis: 4, ...CL },
  { von: 5, bis: 5, name: "Europa League", farbe: "#22B8CF" },
  { von: 6, bis: 6, name: "Conference League", farbe: "#4CC38A" },
  { von: 17, bis: 18, name: "Abstieg", farbe: "#E5484D" },
];

function mitLinien(
  tabelle: (TabellenZeile | null)[],
  zonen: Zone[],
  meinTeam: string[] = [],
) {
  render(<FussballAnsicht daten={{ ...DATEN, tabelle, zonen, meinTeam }} />);
  // Linien und Legende gelten für den ganzen Ausschnitt, die kurze Tabelle zeigt nur 4 Zeilen (ADR 0015).
  const mehr = screen.queryByRole("button", { name: /Mehr Plätze/ });
  if (mehr) fireEvent.click(mehr);
  return screen
    .getAllByRole("row")
    .filter((reihe) => reihe.hasAttribute("data-linie"))
    .map((reihe) => reihe.textContent?.match(/^\d+/)?.[0]);
}

test("nach Platz 4 kommt eine Linie, wenn Platz 5 folgt", () => {
  const tabelle = [
    zeile(1, "1", "Eins"),
    null,
    zeile(3, "3", "Drei"),
    zeile(4, "4", "Vier"),
    zeile(5, "5", "Fünf"),
  ];
  expect(mitLinien(tabelle, [{ von: 1, bis: 4, ...CL }])).toEqual(["4"]);
});

test("keine Linie über eine Lücke", () => {
  const tabelle = [
    zeile(1, "1", "Eins"),
    null,
    zeile(4, "4", "Vier"),
    null,
    zeile(7, "7", "Sieben"),
  ];
  expect(mitLinien(tabelle, [{ von: 1, bis: 4, ...CL }])).toEqual([]);
});

test("bei gleichem Platz steht die Linie unter dem letzten Team davon", () => {
  const tabelle = [
    zeile(3, "3", "Drei"),
    zeile(4, "4", "Vier"),
    zeile(4, "44", "AuchVier"),
    zeile(6, "6", "Sechs"),
  ];
  expect(mitLinien(tabelle, [{ von: 1, bis: 4, ...CL }])).toEqual(["4"]);
  expect(
    screen.getByRole("row", { name: /AuchVier/ }).hasAttribute("data-linie"),
  ).toBe(true);
});

test("Mein Team an der Grenze hat Markierung und Linie", () => {
  mitLinien(
    [zeile(4, "4", "Vier"), zeile(5, "5", "Fünf")],
    [{ von: 1, bis: 4, ...CL }],
    ["4"],
  );
  const reihe = screen.getByRole("row", { name: /Vier/ });
  expect(reihe.hasAttribute("data-mein-team")).toBe(true);
  expect(reihe.hasAttribute("data-linie")).toBe(true);
  expect(reihe.getAttribute("data-zone")).toBe("Champions League");
});

test("jede Zeile trägt ihre Zone", () => {
  mitLinien([zeile(4, "4", "Vier"), zeile(5, "5", "Fünf")], ZONEN_BL);
  expect(
    screen.getByRole("row", { name: /Fünf/ }).getAttribute("data-zone"),
  ).toBe("Europa League");
});

test("die Legende nennt nur die Zonen im Ausschnitt", () => {
  mitLinien(
    [
      zeile(1, "1", "Eins"),
      null,
      zeile(4, "4", "Vier"),
      zeile(5, "5", "Fünf"),
      zeile(6, "6", "Sechs"),
    ],
    ZONEN_BL,
  );
  const legende = screen.getByRole("list", { name: "Zonen" });
  expect(
    within(legende)
      .getAllByRole("listitem")
      .map((eintrag) => eintrag.textContent),
  ).toEqual(["Champions League", "Europa League", "Conference League"]);
});

test("Lücke in der Tabelle", () => {
  render(<FussballAnsicht daten={DATEN} />);
  expect(screen.getByText("···")).toBeDefined();
});

test("ein Logo ohne Bild verschwindet", () => {
  const { container } = render(<FussballAnsicht daten={DATEN} />);
  const logo = container.querySelector("img")!;
  fireEvent.error(logo);
  expect(logo.style.visibility).toBe("hidden");
});

test("ein Logo von ESPN kommt für dunklen Grund, sonst normal, sonst gar nicht", () => {
  const normal = "https://a.espncdn.com/i/teamlogos/soccer/500/367.png";
  const { container } = render(<Logo url={normal} />);
  const bild = container.querySelector("img")!;
  expect(bild.src).toBe(
    "https://a.espncdn.com/i/teamlogos/soccer/500-dark/367.png",
  );
  fireEvent.error(bild);
  expect(bild.src).toBe(normal);
  expect(bild.style.visibility).toBe("");
  fireEvent.error(bild);
  expect(bild.style.visibility).toBe("hidden");
});

test("Logos anderer Sportarten behalten ihre Adresse", () => {
  const nfl = "https://a.espncdn.com/i/teamlogos/nfl/500/sea.png";
  const { container } = render(<Logo url={nfl} />);
  expect(container.querySelector("img")!.src).toBe(nfl);
});

test("abgesagte Partie zeigt abgesagt statt Anstoß und Ergebnis", () => {
  const abgesagt: Partie = {
    ...MAINZ_BAYERN,
    id: "9",
    status: "abgesagt",
    heim: team("2950", "Mainz", null),
    gast: team("132", "Bayern", null),
  };
  render(<FussballAnsicht daten={{ ...DATEN, partien: [abgesagt] }} />);
  const partie = screen.getByTestId("partie-9");
  expect(within(partie).getByTestId("feld").textContent).toBe("abgesagt");
  expect(partie.textContent).not.toContain("15:30");
});

test("ohne Tabelle steht ein Hinweis statt der Tabelle", () => {
  const { container } = render(
    <FussballAnsicht daten={{ ...DATEN, tabelle: null }} />,
  );
  expect(screen.getByText("Tabelle gerade nicht erreichbar")).toBeDefined();
  expect(container.querySelector("table")).toBeNull();
});

test("die Abschnitte folgen der Ebene des Kacheltitels", () => {
  const { rerender } = render(<FussballAnsicht daten={DATEN} />);
  expect(screen.getByRole("heading", { level: 4, name: "Tabelle" }));
  rerender(<FussballAnsicht daten={DATEN} ebene={3} />);
  expect(screen.getByRole("heading", { level: 3, name: "Tabelle" }));
});

test("eine Partie mit Spielbericht zeigt den Knopf „Bericht“, der aufklappt", () => {
  const mitBericht = {
    ...KOELN_LEVERKUSEN,
    bericht: "Leverkusen gewann in Köln.",
  };
  render(<FussballAnsicht daten={{ ...DATEN, partien: [mitBericht] }} />);
  const knopf = screen.getByRole("button", {
    name: "KI-Spielbericht aufklappen",
  });
  expect(knopf.textContent).toContain("Bericht");
  expect(knopf.getAttribute("aria-expanded")).toBe("false");
  const kasten = document.getElementById(
    knopf.getAttribute("aria-controls") ?? "",
  );
  expect(kasten?.hidden).toBe(true);

  fireEvent.click(knopf);

  expect(knopf.getAttribute("aria-expanded")).toBe("true");
  expect(knopf.getAttribute("aria-label")).toBe("KI-Spielbericht zuklappen");
  expect(kasten?.hidden).toBe(false);
  expect(kasten?.textContent).toContain("KI-generiert");
  expect(kasten?.textContent).toContain("Leverkusen gewann in Köln.");
});

test("eine Partie ohne Spielbericht hat keinen Knopf", () => {
  render(<FussballAnsicht daten={DATEN} />);
  expect(screen.queryByRole("button", { name: /Spielbericht/ })).toBeNull();
});

test("der Spielbericht erscheint als Text, nicht als HTML", () => {
  const mitBericht = { ...KOELN_LEVERKUSEN, bericht: "<b>fett</b>" };
  render(<FussballAnsicht daten={{ ...DATEN, partien: [mitBericht] }} />);
  fireEvent.click(
    screen.getByRole("button", { name: "KI-Spielbericht aufklappen" }),
  );
  const partie = screen.getByTestId("partie-2");
  expect(partie.textContent).toContain("<b>fett</b>");
  expect(partie.querySelector("b")).toBeNull();
});

test("die Tabelle zeigt zunächst 4 Zeilen, „Mehr Plätze“ den ganzen Ausschnitt", () => {
  const tabelle = [1, 2, 3, 4, 5, 6].map((platz) =>
    zeile(platz, `t${platz}`, `Team ${platz}`),
  );
  render(<FussballAnsicht daten={{ ...DATEN, tabelle }} jetzt={SONNTAG} />);
  expect(screen.getAllByRole("row")).toHaveLength(5);
  fireEvent.click(screen.getByRole("button", { name: /Mehr Plätze/ }));
  expect(screen.getAllByRole("row")).toHaveLength(7);
});

test("steht Mein Team weit hinten, zeigt die kurze Tabelle Platz 1 und Mein Team mit Nachbarn", () => {
  const tabelle = [
    zeile(1, "a", "Erster"),
    null,
    zeile(8, "h", "Acht"),
    zeile(9, "i", "Neun"),
    zeile(10, "132", "Bayern"),
    zeile(11, "k", "Elf"),
    zeile(12, "l", "Zwölf"),
  ];
  render(<FussballAnsicht daten={{ ...DATEN, tabelle }} jetzt={SONNTAG} />);
  const reihen = screen
    .getAllByRole("row")
    .slice(1)
    .map((reihe) => reihe.textContent?.match(/^\d+/)?.[0] ?? "···");
  expect(reihen).toEqual(["1", "···", "9", "10", "11"]);
});
