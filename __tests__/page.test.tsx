import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import Page from "@/app/page";
import { holeDashboard, merkeGelesen } from "@/lib/kacheln/abruf";
import type { DashboardAntwort, KachelDaten } from "@/lib/kacheln/typen";

vi.mock("@/app/login/actions", () => ({ abmelden: vi.fn() }));
vi.mock("@/lib/kacheln/abruf", () => ({
  holeDashboard: vi.fn(),
  merkeGelesen: vi.fn(),
}));
const replace = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));

const ZEIT = "2026-11-08T13:32:07.000Z";
const OK: DashboardAntwort = {
  zeit: ZEIT,
  kacheln: [
    {
      id: "ki-news",
      titel: "KI-News",
      aussehen: { farbe: "#8E99A8" },
      status: "ok",
      daten: {
        art: "ki-news",
        absender: [
          {
            name: "Anthropic",
            aussehen: { farbe: "#8E99A8" },
            meldungen: [
              {
                titel: "Introducing Claude",
                link: "https://www.anthropic.com/news/claude",
                zeit: "2026-11-08T10:00:00.000Z",
              },
            ],
            letzteMeldung: "2026-11-08T10:00:00.000Z",
            erreichbar: true,
          },
        ],
      },
      stand: ZEIT,
    },
  ],
};

// Fensterbreite für den Reiter Sport (ADR 0015): ab 900 px Liste und Detail nebeneinander. Standard in den Tests: Mac.
function fenster(breit: boolean) {
  window.matchMedia = vi.fn().mockReturnValue({
    matches: breit,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }) as unknown as typeof window.matchMedia;
}

beforeEach(() => {
  vi.mocked(holeDashboard).mockReset();
  vi.mocked(merkeGelesen).mockReset();
  vi.mocked(merkeGelesen).mockResolvedValue(true);
  fenster(true);
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

// Die Kacheln stehen in ihren Reitern, beim Öffnen ist „Heute“ vorn (ADR 0014).
async function oeffne(reiter: string) {
  const bereiche = await screen.findByRole("navigation", { name: "Bereiche" });
  fireEvent.click(
    // Abzeichen hängen sich an den Namen („Sport, live“), deshalb nur der Anfang.
    await within(bereiche).findByRole("button", {
      name: (name) => name === reiter || name.startsWith(`${reiter},`),
    }),
  );
}

test("zeigt Datum, Zeit der Aktualisierung, Kachel und Abmelden", async () => {
  vi.mocked(holeDashboard).mockResolvedValue(OK);
  render(<Page />);

  expect(
    await screen.findByRole("heading", {
      level: 1,
      name: "Sonntag, 8. November",
    }),
  ).toBeDefined();
  expect(screen.getByText("Sonntag")).toBeDefined();
  expect(screen.getByText("Aktualisiert 14:32")).toBeDefined();
  await oeffne("KI-News");
  expect(
    screen.getByRole("heading", { level: 2, name: "KI-News" }),
  ).toBeDefined();
  expect(
    screen.getByRole("link", { name: /Introducing Claude/ }),
  ).toBeDefined();
  expect(screen.getByRole("button", { name: "Abmelden" })).toBeDefined();
});

test("zeigt vor der ersten Antwort, dass geladen wird", () => {
  vi.mocked(holeDashboard).mockReturnValue(new Promise(() => {}));
  render(<Page />);
  expect(screen.getByText("Lädt …")).toBeDefined();
});

test("wechselt zum Login, wenn die Sitzung abgelaufen ist", async () => {
  vi.mocked(holeDashboard).mockResolvedValue("abgemeldet");
  render(<Page />);

  await waitFor(() => expect(replace).toHaveBeenCalledWith("/login"));
});

test("ein gescheiterter erster Abruf zeigt den Hinweis statt einer leeren Seite", async () => {
  vi.mocked(holeDashboard).mockResolvedValue(null);
  render(<Page />);

  expect(await screen.findByText("Neuer Versuch in 1 Minute.")).toBeDefined();
  expect(screen.queryByText("Lädt …")).toBeNull();
});

test("nach erneutem Versuch verschwindet der Hinweis", async () => {
  vi.mocked(holeDashboard).mockResolvedValueOnce(null).mockResolvedValue(OK);
  render(<Page />);

  fireEvent.click(
    await screen.findByRole("button", { name: "Jetzt erneut versuchen" }),
  );
  await oeffne("KI-News");

  expect(
    await screen.findByRole("heading", { level: 2, name: "KI-News" }),
  ).toBeDefined();
  expect(screen.queryByText("Daten gerade nicht erreichbar.")).toBeNull();
});

test("während des erneuten Versuchs ist der Knopf gesperrt und sagt das", async () => {
  vi.mocked(holeDashboard)
    .mockResolvedValueOnce(null)
    .mockReturnValueOnce(new Promise(() => {}));
  render(<Page />);

  fireEvent.click(
    await screen.findByRole("button", { name: "Jetzt erneut versuchen" }),
  );

  const knopf = await screen.findByRole("button", { name: "Wird versucht …" });
  expect((knopf as HTMLButtonElement).disabled).toBe(true);
});

test("wenn alle Kacheln scheitern, behauptet der Kopf keine Aktualisierung", async () => {
  vi.mocked(holeDashboard).mockResolvedValue({
    zeit: ZEIT,
    kacheln: [
      {
        id: "ki-news",
        titel: "KI-News",
        aussehen: { farbe: "#8E99A8" },
        status: "fehler",
      },
    ],
  });
  render(<Page />);
  await oeffne("KI-News");

  expect(await screen.findByText("Neuer Versuch in 1 Minute.")).toBeDefined();
  expect(screen.queryByText("Aktualisiert 14:32")).toBeNull();
});

test("eine Kachel unbekannter Art bittet ums Neuladen", async () => {
  vi.mocked(holeDashboard).mockResolvedValue({
    zeit: ZEIT,
    kacheln: [
      {
        id: "neu",
        titel: "Neu",
        aussehen: { farbe: "#8E99A8" },
        status: "ok",
        daten: { art: "unbekannt" } as unknown as KachelDaten,
        stand: ZEIT,
      },
    ],
  });
  render(<Page />);
  await oeffne("Neu");

  expect(
    await screen.findByText("Neue Kachel, bitte die Seite neu laden."),
  ).toBeDefined();
});

test("↻ holt die Kachel frisch, erneut versuchen und der Takt fragen ohne Argument", async () => {
  vi.mocked(holeDashboard).mockResolvedValueOnce(null).mockResolvedValue(OK);
  render(<Page />);

  fireEvent.click(
    await screen.findByRole("button", { name: "Jetzt erneut versuchen" }),
  );
  await oeffne("KI-News");
  fireEvent.click(
    await screen.findByRole("button", { name: "KI-News aktualisieren" }),
  );

  await waitFor(() => expect(holeDashboard).toHaveBeenCalledTimes(3));
  expect(vi.mocked(holeDashboard).mock.calls).toEqual([
    [undefined],
    [undefined],
    ["ki-news"],
  ]);
});

test("zeigt die Bundesliga-Kachel", async () => {
  vi.mocked(holeDashboard).mockResolvedValue({
    zeit: ZEIT,
    kacheln: [
      {
        id: "bundesliga",
        titel: "Bundesliga",
        aussehen: { farbe: "#8E99A8" },
        status: "ok",
        daten: {
          art: "fussball",
          titel: "9. Spieltag",
          tage: ["2026-11-08"],
          partien: [],
          tabelle: [],
          meinTeam: ["132"],
          zonen: [],
        },
        stand: ZEIT,
      },
      ...OK.kacheln,
    ],
  });
  render(<Page />);
  await oeffne("Bundesliga");

  expect(
    await screen.findByRole("heading", { level: 2, name: "Bundesliga" }),
  ).toBeDefined();
  expect(
    screen.getByRole("heading", { name: "9. Spieltag · So 8. November" }),
  ).toBeDefined();
  await oeffne("KI-News");
  expect(
    screen.getByRole("heading", { level: 2, name: "KI-News" }),
  ).toBeDefined();
});

test("die Fußball-Kacheln stehen unter Sport, die KI-News für sich", async () => {
  const fussball = (id: string, titel: string) => ({
    id,
    titel,
    aussehen: { farbe: "#E3343F" },
    gruppe: "Sport",
    status: "fehler" as const,
  });
  vi.mocked(holeDashboard).mockResolvedValue({
    zeit: ZEIT,
    kacheln: [
      fussball("bundesliga", "Bundesliga"),
      fussball("premier-league", "Premier League"),
      ...OK.kacheln,
    ],
  });
  render(<Page />);

  await oeffne("Sport");
  const sport = await screen.findByRole("region", { name: "Sport" });
  const wettbewerbe = within(sport).getByRole("navigation", {
    name: "Wettbewerbe",
  });
  expect(within(wettbewerbe).getByRole("button", { name: /Bundesliga/ }));
  expect(within(wettbewerbe).getByRole("button", { name: /Premier League/ }));
  expect(within(sport).getByRole("heading", { level: 3, name: "Bundesliga" }));
  expect(screen.queryByRole("heading", { name: "KI-News" })).toBeNull();
  await oeffne("KI-News");
  expect(screen.getByRole("heading", { level: 2, name: "KI-News" }));
});

test("Kacheln einer Gruppe stehen in einem Reiter, auch wenn sie getrennt eingestellt sind", async () => {
  const fehlerLog = vi.spyOn(console, "error").mockImplementation(() => {});
  const sport = (id: string) => ({
    id,
    titel: id,
    aussehen: { farbe: "#E3343F" },
    gruppe: "Sport",
    status: "fehler" as const,
  });
  vi.mocked(holeDashboard).mockResolvedValue({
    zeit: ZEIT,
    kacheln: [sport("bl"), ...OK.kacheln, sport("pl")],
  });
  render(<Page />);
  await oeffne("Sport");

  const bereich = await screen.findByRole("region", { name: "Sport" });
  const wettbewerbe = within(bereich).getByRole("navigation", {
    name: "Wettbewerbe",
  });
  expect(
    within(wettbewerbe).getByRole("button", { name: /^bl/ }),
  ).toBeDefined();
  expect(
    within(wettbewerbe).getByRole("button", { name: /^pl/ }),
  ).toBeDefined();
  expect(
    fehlerLog.mock.calls.some((aufruf) => String(aufruf[0]).includes("key")),
  ).toBe(false);
  fehlerLog.mockRestore();
});

test("Reiter wechseln zeigt die Kacheln des Reiters und ruft nicht neu ab", async () => {
  vi.mocked(holeDashboard).mockResolvedValue({
    zeit: ZEIT,
    kacheln: [
      {
        id: "bundesliga",
        titel: "Bundesliga",
        aussehen: { farbe: "#E3343F" },
        gruppe: "Sport",
        status: "fehler",
      },
      ...OK.kacheln,
    ],
  });
  render(<Page />);

  const bereiche = await screen.findByRole("navigation", { name: "Bereiche" });
  const heute = within(bereiche).getByRole("button", { name: "Heute" });
  await waitFor(() => expect(heute.getAttribute("aria-current")).toBe("page"));

  fireEvent.click(within(bereiche).getByRole("button", { name: "Sport" }));
  expect(screen.getByRole("heading", { name: "Bundesliga" })).toBeDefined();
  expect(screen.queryByRole("link", { name: /Introducing Claude/ })).toBeNull();

  fireEvent.click(within(bereiche).getByRole("button", { name: "KI-News" }));
  expect(
    screen.getByRole("link", { name: /Introducing Claude/ }),
  ).toBeDefined();
  expect(screen.queryByRole("heading", { name: "Bundesliga" })).toBeNull();
  expect(holeDashboard).toHaveBeenCalledTimes(1);
});

const BUNDESLIGA_LIVE: DashboardAntwort["kacheln"][number] = {
  id: "bundesliga",
  titel: "Bundesliga",
  aussehen: { farbe: "#E3343F", kuerzel: "BL" },
  gruppe: "Sport",
  status: "ok",
  daten: {
    art: "fussball",
    titel: "12. Spieltag",
    tage: ["2026-11-08"],
    partien: [
      {
        id: "bl-live",
        anstoss: "2026-11-08T12:30:00.000Z",
        status: "laeuft",
        minute: "35'",
        heim: { id: "132", name: "Bayern", logo: null, tore: 1 },
        gast: { id: "28", name: "Union", logo: null, tore: 0 },
        tore: [],
      },
    ],
    tabelle: [
      {
        platz: 1,
        id: "132",
        name: "Bayern",
        logo: null,
        spiele: 11,
        differenz: 30,
        punkte: 31,
      },
    ],
    meinTeam: ["132"],
    zonen: [],
  },
  stand: ZEIT,
};

test("Heute zeigt Jetzt live, Mein Team mit Platz und neue KI-News", async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(ZEIT) });
  vi.mocked(holeDashboard).mockResolvedValue({
    zeit: ZEIT,
    kacheln: [BUNDESLIGA_LIVE, ...OK.kacheln],
  });
  render(<Page />);

  const live = await screen.findByRole("region", { name: "Jetzt live" });
  expect(within(live).getByTestId("partie-bl-live")).toBeDefined();
  const meinTeam = screen.getByRole("region", { name: "Mein Team" });
  expect(within(meinTeam).getByText("Platz 1 · 31 Pkt")).toBeDefined();
  const neu = screen.getByRole("region", { name: "Neu in den KI-News" });
  expect(
    within(neu).getByRole("link", { name: /Introducing Claude/ }),
  ).toBeDefined();
  const bereiche = screen.getByRole("navigation", { name: "Bereiche" });
  expect(
    within(bereiche).getByRole("button", { name: "KI-News, 1 neu" }),
  ).toBeDefined();
  expect(
    within(bereiche).getByRole("button", { name: "Sport, live" }),
  ).toBeDefined();
  expect(
    within(live).getByTestId("partie-bl-live").getAttribute("data-mein-team"),
  ).toBe("true");
  vi.useRealTimers();
});

test("Heute ohne laufende Partie und ohne Neues: keine Karte Jetzt live, Hinweis bei den KI-News", async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-11-20T12:00:00Z") });
  vi.mocked(holeDashboard).mockResolvedValue(OK);
  render(<Page />);

  const neu = await screen.findByRole("region", { name: "Neu in den KI-News" });
  expect(within(neu).getByText("Gerade nichts Neues")).toBeDefined();
  expect(within(neu).queryByText("Keine neue Meldung")).toBeNull();
  expect(screen.queryByRole("region", { name: "Jetzt live" })).toBeNull();
  vi.useRealTimers();
});

test("Heute mit einer Kachel im Fehler zeigt die übrigen", async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(ZEIT) });
  vi.mocked(holeDashboard).mockResolvedValue({
    zeit: ZEIT,
    kacheln: [
      {
        id: "bundesliga",
        titel: "Bundesliga",
        aussehen: { farbe: "#E3343F", kuerzel: "BL" },
        gruppe: "Sport",
        status: "fehler",
      },
      ...OK.kacheln,
    ],
  });
  render(<Page />);

  expect(
    await screen.findByRole("region", { name: "Neu in den KI-News" }),
  ).toBeDefined();
  expect(screen.queryByRole("region", { name: "Mein Team" })).toBeNull();
  vi.useRealTimers();
});

test("aus Heute in den Reiter springen, über einen Wettbewerb bis zu seiner Kachel", async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(ZEIT) });
  const scrollIntoView = vi.fn();
  Element.prototype.scrollIntoView = scrollIntoView;
  vi.mocked(holeDashboard).mockResolvedValue({
    zeit: ZEIT,
    kacheln: [BUNDESLIGA_LIVE, ...OK.kacheln],
  });
  render(<Page />);
  const bereiche = await screen.findByRole("navigation", { name: "Bereiche" });
  const aktiv = () =>
    within(bereiche)
      .getAllByRole("button")
      .find((knopf) => knopf.getAttribute("aria-current") === "page")
      ?.textContent;

  const live = await screen.findByRole("region", { name: "Jetzt live" });
  fireEvent.click(within(live).getByRole("button", { name: /Bundesliga/ }));
  expect(aktiv()).toMatch(/^Sport/);
  await waitFor(() => expect(scrollIntoView).toHaveBeenCalled());
  expect(scrollIntoView.mock.contexts[0]).toBe(
    document.getElementById("bundesliga"),
  );

  fireEvent.click(within(bereiche).getByRole("button", { name: "Heute" }));
  fireEvent.click(
    screen.getByRole("button", { name: /Alle Meldungen im Reiter KI-News/ }),
  );
  expect(aktiv()).toMatch(/^KI-News/);

  fireEvent.click(within(bereiche).getByRole("button", { name: "Heute" }));
  fireEvent.click(
    screen.getByRole("button", { name: /Alles im Reiter Sport/ }),
  );
  expect(aktiv()).toMatch(/^Sport/);
});

test("Links zu Artikeln in Heute öffnen die Quelle, nicht den Reiter", async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(ZEIT) });
  vi.mocked(holeDashboard).mockResolvedValue(OK);
  render(<Page />);

  const link = await screen.findByRole("link", { name: /Introducing Claude/ });
  expect(link.getAttribute("href")).toBe(
    "https://www.anthropic.com/news/claude",
  );
  expect(link.getAttribute("target")).toBe("_blank");
});

test("Mein Team zeigt Name, nächste Partie mit Anstoß und Chips je Wettbewerb mit Marke", async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(ZEIT) });
  const daten = BUNDESLIGA_LIVE.status === "ok" && BUNDESLIGA_LIVE.daten;
  if (!daten || daten.art !== "fussball") throw new Error("Testdaten");
  const naechste = {
    ...daten.partien[0],
    id: "cl-naechste",
    anstoss: "2026-11-25T20:00:00.000Z",
    status: "vorher" as const,
    minute: null,
    heim: { id: "132", name: "Bayern", logo: null, tore: null },
    gast: { id: "359", name: "Arsenal", logo: null, tore: null },
  };
  vi.mocked(holeDashboard).mockResolvedValue({
    zeit: ZEIT,
    kacheln: [
      BUNDESLIGA_LIVE,
      {
        ...BUNDESLIGA_LIVE,
        id: "champions-league",
        titel: "Champions League",
        aussehen: { farbe: "#5B8DEF", kuerzel: "CL" },
        daten: { ...daten, partien: [naechste] },
      },
    ],
  });
  render(<Page />);

  // Aussehen H3: die nächste Partie unter „Später und demnächst“, Plätze je Wettbewerb unter „Mein Team“.
  const demnaechst = await screen.findByRole("region", {
    name: "Später und demnächst",
  });
  const cl = within(demnaechst).getByRole("button", {
    name: /Bayern – Arsenal/,
  });
  expect(cl.textContent).toContain("Champions League");
  expect(cl.textContent).toContain("21:00");
  expect(cl.textContent).toContain("Mi 25. November");
  const live = screen.getByRole("region", { name: "Jetzt live" });
  expect(within(live).getByTestId("partie-bl-live")).toBeDefined();
  const meinTeam = screen.getByRole("region", { name: "Mein Team" });
  expect(within(meinTeam).getAllByText("Platz 1 · 31 Pkt")).toHaveLength(2);
  expect(within(meinTeam).getByText("Bundesliga")).toBeDefined();
  expect(within(meinTeam).getByText("Champions League")).toBeDefined();
});

test("Neu in den KI-News zeigt die neueste groß und höchstens 3 weitere", async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(ZEIT) });
  const meldungen = Array.from({ length: 9 }, (_, i) => ({
    titel: `Meldung ${i + 1}`,
    link: `https://example.com/${i + 1}`,
    zeit: new Date(Date.parse(ZEIT) - (i + 1) * 60_000).toISOString(),
  }));
  vi.mocked(holeDashboard).mockResolvedValue({
    zeit: ZEIT,
    kacheln: [
      {
        id: "ki-news",
        titel: "KI-News",
        aussehen: { farbe: "#8E99A8" },
        status: "ok",
        daten: {
          art: "ki-news",
          absender: [
            {
              name: "Anthropic",
              aussehen: { farbe: "#8E99A8" },
              meldungen,
              letzteMeldung: meldungen[0].zeit,
              erreichbar: true,
            },
          ],
        },
        stand: ZEIT,
      },
    ],
  });
  render(<Page />);

  const neu = await screen.findByRole("region", { name: "Neu in den KI-News" });
  expect(within(neu).getByRole("heading", { name: "Meldung 1" })).toBeDefined();
  expect(within(neu).getAllByRole("link")).toHaveLength(4);
  expect(within(neu).queryByRole("link", { name: /Meldung 5/ })).toBeNull();
});

test("ohne neue Meldung führt der Knopf trotzdem in den Reiter KI-News", async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-11-20T12:00:00Z") });
  vi.mocked(holeDashboard).mockResolvedValue(OK);
  render(<Page />);

  fireEvent.click(
    await screen.findByRole("button", {
      name: /Alle Meldungen im Reiter KI-News/,
    }),
  );
  expect(
    within(screen.getByRole("navigation", { name: "Bereiche" }))
      .getByRole("button", { name: "KI-News" })
      .getAttribute("aria-current"),
  ).toBe("page");
});

test("Heute nennt Kacheln, die gerade nicht erreichbar sind, und führt zu ihnen", async () => {
  vi.mocked(holeDashboard).mockResolvedValue({
    zeit: ZEIT,
    kacheln: [
      {
        id: "ki-news",
        titel: "KI-News",
        aussehen: { farbe: "#8E99A8" },
        status: "fehler",
      },
    ],
  });
  render(<Page />);

  const hinweis = await screen.findByRole("region", {
    name: "Gerade nicht erreichbar",
  });
  fireEvent.click(within(hinweis).getByRole("button", { name: /KI-News/ }));
  expect(await screen.findByText("Neuer Versuch in 1 Minute.")).toBeDefined();
});

test("Heute zeigt eine laufende Session der Formel 1 unter Jetzt live", async () => {
  vi.mocked(holeDashboard).mockResolvedValue({
    zeit: ZEIT,
    kacheln: [
      {
        id: "formel-1",
        titel: "Formel 1",
        aussehen: { farbe: "#0E8F82", kuerzel: "F1" },
        gruppe: "Sport",
        status: "ok",
        daten: {
          art: "formel-1",
          rennen: {
            saison: 2026,
            runde: 22,
            name: "Großer Preis von Katar",
            ort: "Lusail",
            sessions: [
              { art: "rennen", name: "Rennen", start: ZEIT, status: "laeuft" },
            ],
          },
          letzteRunde: 23,
          winterpause: false,
          ergebnis: null,
          fahrer: null,
          teams: null,
          wertungNachRunde: null,
          saisonstart: null,
        },
        stand: ZEIT,
      },
    ],
  });
  render(<Page />);

  const live = await screen.findByRole("region", { name: "Jetzt live" });
  expect(within(live).getByRole("button", { name: /Formel 1/ })).toBeDefined();
  expect(within(live).getByText("Rennen läuft")).toBeDefined();
  expect(within(live).getByText("Großer Preis von Katar")).toBeDefined();
  expect(
    screen.getByRole("button", { name: /Alles im Reiter Sport/ }),
  ).toBeDefined();
});

test("die Reiter stehen im Kopf der Seite", async () => {
  vi.mocked(holeDashboard).mockResolvedValue(OK);
  render(<Page />);
  const kopf = await screen.findByRole("banner");
  expect(
    within(kopf).getByRole("navigation", { name: "Bereiche" }),
  ).toBeDefined();
});

const SPORT_ZWEI: DashboardAntwort = {
  zeit: ZEIT,
  kacheln: [
    BUNDESLIGA_LIVE,
    {
      id: "premier-league",
      titel: "Premier League",
      aussehen: { farbe: "#B061D1", kuerzel: "PL" },
      gruppe: "Sport",
      status: "fehler",
    },
    ...OK.kacheln,
  ],
};

test("Sport am Mac: Liste und Detail nebeneinander, Live zuerst, Klick wechselt den Wettbewerb", async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(ZEIT) });
  vi.mocked(holeDashboard).mockResolvedValue(SPORT_ZWEI);
  render(<Page />);
  await oeffne("Sport");

  const liste = await screen.findByRole("navigation", { name: "Wettbewerbe" });
  const bl = within(liste).getByRole("button", { name: /Bundesliga/ });
  expect(bl.getAttribute("aria-current")).toBe("true");
  expect(bl.textContent).toContain("Bayern 1:0 Union · 35'");
  expect(
    within(liste).getByRole("button", { name: /Premier League/ }).textContent,
  ).toContain("gerade nicht erreichbar");
  expect(screen.getByRole("heading", { name: "Bundesliga" })).toBeDefined();

  fireEvent.click(
    within(liste).getByRole("button", { name: /Premier League/ }),
  );
  expect(screen.getByRole("heading", { name: "Premier League" })).toBeDefined();
  expect(screen.queryByRole("heading", { name: "Bundesliga" })).toBeNull();
  expect(screen.getByText("Neuer Versuch in 1 Minute.")).toBeDefined();

  await oeffne("Heute");
  await oeffne("Sport");
  expect(screen.getByRole("heading", { name: "Premier League" })).toBeDefined();
  expect(holeDashboard).toHaveBeenCalledTimes(1);
});

test("Sport am iPhone: erst die Liste, ein Tipp öffnet das Detail, „‹ Sport“ führt zurück", async () => {
  fenster(false);
  vi.mocked(holeDashboard).mockResolvedValue(SPORT_ZWEI);
  render(<Page />);
  await oeffne("Sport");

  const liste = await screen.findByRole("navigation", { name: "Wettbewerbe" });
  expect(screen.queryByRole("heading", { name: "Bundesliga" })).toBeNull();
  fireEvent.click(within(liste).getByRole("button", { name: /Bundesliga/ }));
  expect(screen.getByRole("heading", { name: "Bundesliga" })).toBeDefined();
  expect(screen.queryByRole("navigation", { name: "Wettbewerbe" })).toBeNull();

  fireEvent.click(screen.getByRole("button", { name: "‹ Sport" }));
  expect(screen.getByRole("navigation", { name: "Wettbewerbe" })).toBeDefined();
  expect(screen.queryByRole("heading", { name: "Bundesliga" })).toBeNull();
});

// Eine Fußball-Kachel aus Partien, Mein Team ist Bayern (132).
function fussballKachel(
  id: string,
  titel: string,
  kuerzel: string,
  partien: {
    id: string;
    anstoss: string;
    status: "vorher" | "laeuft" | "vorbei";
    heim: string;
    gast: string;
    zeitOffen?: true;
  }[],
): DashboardAntwort["kacheln"][number] {
  const team = (name: string, vorher: boolean, tore: number) => ({
    id: name === "Bayern" ? "132" : name,
    name,
    logo: null,
    tore: vorher ? null : tore,
  });
  return {
    id,
    titel,
    aussehen: { farbe: "#E3343F", kuerzel },
    gruppe: "Sport",
    status: "ok",
    daten: {
      art: "fussball",
      titel: "Spieltag",
      tage: [],
      partien: partien.map((p) => ({
        id: p.id,
        anstoss: p.anstoss,
        zeitOffen: p.zeitOffen,
        status: p.status,
        minute: p.status === "laeuft" ? "35'" : null,
        heim: team(p.heim, p.status === "vorher", 2),
        gast: team(p.gast, p.status === "vorher", 1),
        tore: [],
      })),
      tabelle: null,
      meinTeam: ["132"],
      zonen: [],
    },
    stand: ZEIT,
  };
}

test("Heute: „Zuletzt“ zeigt das Ergebnis von gestern, „Später und demnächst“ höchstens 4 nach Anstoß", async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(ZEIT) });
  vi.mocked(holeDashboard).mockResolvedValue({
    zeit: ZEIT,
    kacheln: [
      fussballKachel("bundesliga", "Bundesliga", "BL", [
        {
          id: "gestern",
          anstoss: "2026-11-07T14:30:00Z",
          status: "vorbei",
          heim: "Bayern",
          gast: "Freiburg",
        },
        {
          id: "bl-n",
          anstoss: "2026-11-14T14:30:00Z",
          status: "vorher",
          heim: "Bayern",
          gast: "Mainz",
        },
      ]),
      fussballKachel("champions-league", "Champions League", "CL", [
        {
          id: "cl-n",
          anstoss: "2026-11-10T20:00:00Z",
          status: "vorher",
          heim: "Inter",
          gast: "Bayern",
        },
        {
          id: "uralt",
          anstoss: "2026-11-01T20:00:00Z",
          status: "vorbei",
          heim: "Bayern",
          gast: "Benfica",
        },
      ]),
      fussballKachel("pokal", "Pokal", "PO", [
        {
          id: "po-n",
          anstoss: "2026-11-09T18:00:00Z",
          status: "vorher",
          heim: "Bayern",
          gast: "Kiel",
        },
      ]),
      fussballKachel("supercup", "Supercup", "SC", [
        {
          id: "sc-n",
          anstoss: "2026-11-20T18:00:00Z",
          status: "vorher",
          heim: "Bayern",
          gast: "Wolfsburg",
        },
      ]),
      fussballKachel("test", "Testspiel", "TS", [
        {
          id: "ts-n",
          anstoss: "2026-11-25T18:00:00Z",
          status: "vorher",
          heim: "Bayern",
          gast: "Ajax",
        },
      ]),
    ],
  });
  render(<Page />);

  const zuletzt = await screen.findByRole("region", { name: "Zuletzt" });
  const ergebnisse = within(zuletzt).getAllByRole("button");
  expect(ergebnisse).toHaveLength(1);
  expect(ergebnisse[0].textContent).toContain("Bayern 2:1 Freiburg");
  expect(ergebnisse[0].textContent).toContain("gestern");

  const demnaechst = screen.getByRole("region", {
    name: "Später und demnächst",
  });
  expect(
    within(demnaechst)
      .getAllByRole("button")
      .map((knopf) => knopf.querySelector("b")?.textContent),
  ).toEqual([
    "Bayern – Kiel",
    "Inter – Bayern",
    "Bayern – Mainz",
    "Bayern – Wolfsburg",
  ]);
});

test("Heute: Live-Kachel mit Überschrift, „Alles im Reiter Sport“ direkt darunter", async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(ZEIT) });
  vi.mocked(holeDashboard).mockResolvedValue({
    zeit: ZEIT,
    kacheln: [BUNDESLIGA_LIVE, ...OK.kacheln],
  });
  render(<Page />);

  const live = await screen.findByRole("region", { name: "Jetzt live" });
  expect(
    within(live).getByRole("heading", { name: /Bundesliga · live/ }),
  ).toBeDefined();
  const alles = screen.getByRole("button", { name: /Alles im Reiter Sport/ });
  const ki = screen.getByRole("region", { name: "Neu in den KI-News" });
  expect(
    live.compareDocumentPosition(alles) & Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
  expect(
    alles.compareDocumentPosition(ki) & Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
});

test("Heute: spielen zwei Teams von Mein Team gegeneinander, steht die Partie nur einmal", async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(ZEIT) });
  const cl = fussballKachel("champions-league", "Champions League", "CL", [
    {
      id: "duell",
      anstoss: "2026-11-10T20:00:00Z",
      status: "vorher",
      heim: "Bayern",
      gast: "359",
    },
    {
      id: "vorher",
      anstoss: "2026-11-07T20:00:00Z",
      status: "vorbei",
      heim: "359",
      gast: "Bayern",
    },
  ]);
  if (cl.status !== "ok" || cl.daten.art !== "fussball")
    throw new Error("Testdaten");
  cl.daten.meinTeam = ["132", "359"];
  const fehlerLog = vi.spyOn(console, "error").mockImplementation(() => {});
  vi.mocked(holeDashboard).mockResolvedValue({ zeit: ZEIT, kacheln: [cl] });
  render(<Page />);

  const demnaechst = await screen.findByRole("region", {
    name: "Später und demnächst",
  });
  expect(within(demnaechst).getAllByRole("button")).toHaveLength(1);
  const zuletzt = screen.getByRole("region", { name: "Zuletzt" });
  expect(within(zuletzt).getAllByRole("button")).toHaveLength(1);
  expect(
    fehlerLog.mock.calls.some((aufruf) =>
      String(aufruf[0]).includes("same key"),
    ),
  ).toBe(false);
  fehlerLog.mockRestore();
});

test("Heute: Steht nur der Tag fest, steht „offen“ statt der Uhrzeit", async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(ZEIT) });
  vi.mocked(holeDashboard).mockResolvedValue({
    zeit: ZEIT,
    kacheln: [
      fussballKachel("nfl", "NFL", "NFL", [
        {
          id: "ohne-zeit",
          anstoss: "2026-11-15T05:00Z",
          status: "vorher",
          heim: "Bayern",
          gast: "Mainz",
          zeitOffen: true,
        },
      ]),
    ],
  });
  render(<Page />);

  const demnaechst = await screen.findByRole("region", {
    name: "Später und demnächst",
  });
  const eintrag = within(demnaechst).getByRole("button");
  expect(eintrag.textContent).toContain("offen");
  expect(eintrag.textContent).not.toContain("06:00");
  expect(eintrag.textContent).toContain("15. November");
});

test("Heute: eine geöffnete Meldung verschwindet und zählt nicht mehr", async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(ZEIT) });
  vi.mocked(holeDashboard).mockResolvedValue(OK);
  render(<Page />);

  fireEvent.click(
    await screen.findByRole("link", { name: /Introducing Claude/ }),
  );

  expect(merkeGelesen).toHaveBeenCalledWith(
    "https://www.anthropic.com/news/claude",
    true,
  );
  expect(screen.queryByRole("link", { name: /Introducing Claude/ })).toBeNull();
  const bereiche = screen.getByRole("navigation", { name: "Bereiche" });
  expect(
    within(bereiche).getByRole("button", { name: "KI-News" }),
  ).toBeDefined();
});

test("scheitert das Speichern, ist die Meldung wieder ungelesen", async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(ZEIT) });
  vi.mocked(holeDashboard).mockResolvedValue(OK);
  let antworte: (gespeichert: boolean) => void = () => {};
  vi.mocked(merkeGelesen).mockReturnValue(
    new Promise((fertig) => (antworte = fertig)),
  );
  render(<Page />);

  fireEvent.click(
    await screen.findByRole("link", { name: /Introducing Claude/ }),
  );
  expect(screen.queryByRole("link", { name: /Introducing Claude/ })).toBeNull();
  antworte(false);

  expect(
    await screen.findByRole("link", { name: /Introducing Claude/ }),
  ).toBeDefined();
});

test("Heute: der zweite Klick eines Doppelklicks öffnet nicht die nachgerückte Meldung", async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(ZEIT) });
  vi.mocked(holeDashboard).mockResolvedValue(OK);
  render(<Page />);
  const link = await screen.findByRole("link", { name: /Introducing Claude/ });

  // fireEvent liefert false, wenn preventDefault das Öffnen verhindert hat.
  expect(fireEvent.click(link, { detail: 2 })).toBe(false);
  expect(merkeGelesen).not.toHaveBeenCalled();
  expect(fireEvent.click(link, { detail: 1 })).toBe(true);
  expect(merkeGelesen).toHaveBeenCalledTimes(1);
});
