import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { AbsenderStand } from "@/lib/kacheln/ki-news/laden";
import { KiNewsAnsicht } from "@/lib/kacheln/ki-news/ansicht";

const ANTHROPIC: AbsenderStand = {
  name: "Anthropic",
  aussehen: { farbe: "#E8E6DC", marke: "#D97757" },
  meldungen: [
    {
      titel: "Introducing Claude for Financial Services",
      link: "https://www.anthropic.com/news/claude",
      zeit: "2026-11-08T10:32:00.000Z",
    },
    {
      titel: "Responsible Scaling Policy: October 2026 update",
      link: "https://www.anthropic.com/news/rsp",
      zeit: "2026-11-04T08:00:00.000Z",
    },
  ],
  letzteMeldung: "2026-11-08T10:32:00.000Z",
  erreichbar: true,
};

const DECODER: AbsenderStand = {
  name: "The Decoder",
  aussehen: { farbe: "#7FA8AE" },
  meldungen: [
    {
      titel: "Europäische KI-Verordnung: Was sich ab Januar ändert",
      link: "https://the-decoder.de/ki-verordnung",
      zeit: "2026-11-06T09:00:00.000Z",
    },
  ],
  letzteMeldung: "2026-11-06T09:00:00.000Z",
  erreichbar: true,
};

const OPENAI_RUHIG: AbsenderStand = {
  name: "OpenAI",
  aussehen: { farbe: "#8E99A8" },
  meldungen: [],
  letzteMeldung: "2026-10-30T12:00:00.000Z",
  erreichbar: true,
};

const POCOCK_OHNE: AbsenderStand = {
  name: "Matt Pocock",
  aussehen: { farbe: "#8E99A8" },
  meldungen: [],
  letzteMeldung: null,
  erreichbar: true,
};

const HACKER_NEWS_WEG: AbsenderStand = {
  name: "Hacker News",
  aussehen: { farbe: "#8E99A8" },
  meldungen: [],
  letzteMeldung: null,
  erreichbar: false,
};

const DATEN = {
  art: "ki-news" as const,
  absender: [ANTHROPIC, DECODER, OPENAI_RUHIG, POCOCK_OHNE, HACKER_NEWS_WEG],
};

const markiere = vi.fn();

beforeEach(() => {
  markiere.mockReset();
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-11-08T13:32:00Z") });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

test("zeigt je Absender mit Meldung einen Abschnitt mit Links zum Original", () => {
  render(<KiNewsAnsicht markiere={markiere} daten={DATEN} />);

  expect(
    screen
      .getAllByRole("heading", { level: 3 })
      .map((ueberschrift) => ueberschrift.textContent),
  ).toEqual(["Anthropic", "The Decoder"]);
  const link = screen.getByRole("link", { name: /Introducing Claude/ });
  expect(link.getAttribute("href")).toBe(
    "https://www.anthropic.com/news/claude",
  );
  expect(link.getAttribute("target")).toBe("_blank");
  expect(link.getAttribute("rel")).toBe("noopener noreferrer");
  expect(within(link).getByText("vor 3 Std.")).toBeDefined();
  expect(
    screen.getByText("Europäische KI-Verordnung: Was sich ab Januar ändert"),
  ).toBeDefined();
});

test("jeder Absender trägt seine Hausfarbe, das Quadrat die Marke", () => {
  render(<KiNewsAnsicht markiere={markiere} daten={DATEN} />);
  const anthropic = screen.getByRole("region", { name: "Anthropic" });
  expect(anthropic.style.getPropertyValue("--farbe")).toBe("#E8E6DC");
  expect(anthropic.style.getPropertyValue("--marke")).toBe("#D97757");
  const decoder = screen.getByRole("region", { name: "The Decoder" });
  expect(decoder.style.getPropertyValue("--marke")).toBe("#7FA8AE");
});

test("ein Absender ohne neue Meldung bekommt eine Zeile", () => {
  render(<KiNewsAnsicht markiere={markiere} daten={DATEN} />);

  expect(screen.getByText("OpenAI")).toBeDefined();
  expect(screen.getByText("zuletzt vor 9 Tagen")).toBeDefined();
  expect(screen.getByText("noch keine Meldung")).toBeDefined();
});

test("ein nicht erreichbarer Absender steht rot da, die anderen nicht", () => {
  render(<KiNewsAnsicht markiere={markiere} daten={DATEN} />);

  expect(screen.getByText("nicht erreichbar").className).toContain(
    "text-fehler",
  );
  expect(screen.getByText("zuletzt vor 9 Tagen").className).not.toContain(
    "text-fehler",
  );
});

test("ohne neue Meldung gibt es keinen leeren Abschnitt", () => {
  render(
    <KiNewsAnsicht
      markiere={markiere}
      daten={{ art: "ki-news", absender: [OPENAI_RUHIG, HACKER_NEWS_WEG] }}
    />,
  );

  expect(screen.queryAllByRole("heading", { level: 3 })).toEqual([]);
  expect(screen.queryAllByRole("link")).toEqual([]);
  expect(screen.getByText("OpenAI")).toBeDefined();
});

test("eine Meldung ohne Uhrzeit zeigt Kalendertage und von gestern den Punkt", () => {
  const seite: AbsenderStand = {
    name: "Anthropic",
    aussehen: { farbe: "#8E99A8" },
    meldungen: [
      {
        titel: "Teaching AI to build scientific models",
        link: "https://www.anthropic.com/research/teaching-ai",
        zeit: "2026-11-07T00:00:00.000Z",
        nurDatum: true,
      },
    ],
    letzteMeldung: "2026-11-07T00:00:00.000Z",
    erreichbar: true,
  };
  render(
    <KiNewsAnsicht
      markiere={markiere}
      daten={{ art: "ki-news", absender: [seite] }}
    />,
  );

  const link = screen.getByRole("link", { name: /Teaching AI/ });
  expect(within(link).getByText("gestern")).toBeDefined();
  expect(within(link).getByText("Neu")).toBeDefined();
});

function mitZusammenfassung(zusammenfassung: string) {
  const [erste, zweite] = ANTHROPIC.meldungen;
  return {
    art: "ki-news" as const,
    absender: [
      { ...ANTHROPIC, meldungen: [{ ...erste, zusammenfassung }, zweite] },
    ],
  };
}

test("die Zusammenfassung erscheint erst nach Tipp auf KI, markiert als KI-generiert", () => {
  render(
    <KiNewsAnsicht
      markiere={markiere}
      daten={mitZusammenfassung("Eins. Zwei.")}
    />,
  );
  expect(screen.queryByText("Eins. Zwei.")?.closest("[hidden]")).toBeTruthy();

  fireEvent.click(
    screen.getByRole("button", { name: "KI-Zusammenfassung aufklappen" }),
  );

  expect(screen.getByText("Eins. Zwei.")).toBeTruthy();
  expect(screen.getByText("KI-generiert")).toBeTruthy();
  expect(
    screen.getByRole("link", { name: /Zum Artikel/ }).getAttribute("href"),
  ).toBe("https://www.anthropic.com/news/claude");
  expect(
    screen.getByRole("button", { name: "KI-Zusammenfassung zuklappen" }),
  ).toBeTruthy();
});

test("HTML in der Zusammenfassung erscheint als Text, nicht als HTML", () => {
  const { container } = render(
    <KiNewsAnsicht
      markiere={markiere}
      daten={mitZusammenfassung("<b>fett</b><img src=x>")}
    />,
  );
  fireEvent.click(
    screen.getByRole("button", { name: "KI-Zusammenfassung aufklappen" }),
  );

  expect(screen.getByText("<b>fett</b><img src=x>")).toBeTruthy();
  expect(container.querySelector("b")).toBeNull();
  expect(container.querySelector("img")).toBeNull();
});

test("eine Meldung ohne Zusammenfassung hat keinen Knopf und keine Markierung", () => {
  render(<KiNewsAnsicht markiere={markiere} daten={DATEN} />);

  expect(
    screen.queryByRole("button", { name: /KI-Zusammenfassung/ }),
  ).toBeNull();
  expect(screen.queryByText("KI-generiert")).toBeNull();
});

test("der Knopf zeigt auch zugeklappt auf seinen Kasten", () => {
  const { container } = render(
    <KiNewsAnsicht
      markiere={markiere}
      daten={mitZusammenfassung("Eins. Zwei.")}
    />,
  );
  const knopf = screen.getByRole("button", {
    name: "KI-Zusammenfassung aufklappen",
  });

  const kasten = container.querySelector(
    `[id="${knopf.getAttribute("aria-controls")}"]`,
  );
  expect(kasten?.hasAttribute("hidden")).toBe(true);
});

test("der erste Absender mit Meldungen ist die große Karte", () => {
  render(<KiNewsAnsicht markiere={markiere} daten={DATEN} />);
  expect(
    screen
      .getByRole("region", { name: "Anthropic" })
      .hasAttribute("data-gross"),
  ).toBe(true);
  expect(
    screen
      .getByRole("region", { name: "The Decoder" })
      .hasAttribute("data-gross"),
  ).toBe(false);
});

test("die erste Meldung eines Absenders ist die Schlagzeile", () => {
  render(<KiNewsAnsicht markiere={markiere} daten={DATEN} />);
  const anthropic = screen.getByRole("region", { name: "Anthropic" });
  expect(
    within(anthropic)
      .getAllByRole("heading", { level: 4 })
      .map((ueberschrift) => ueberschrift.textContent),
  ).toEqual(["Introducing Claude for Financial Services"]);
});

test("eine frische Meldung zeigt Neu", () => {
  render(<KiNewsAnsicht markiere={markiere} daten={DATEN} />);
  const link = screen.getByRole("link", { name: /Introducing Claude/ });
  expect(within(link).getByText("Neu")).toBeDefined();
  const alt = screen.getByRole("link", { name: /Responsible Scaling/ });
  expect(within(alt).queryByText("Neu")).toBeNull();
});

test("Titel und „Zum Artikel“ öffnen markiert als gelesen", () => {
  render(
    <KiNewsAnsicht
      markiere={markiere}
      daten={mitZusammenfassung("Eins. Zwei.")}
    />,
  );
  const { link, titel } =
    mitZusammenfassung("Eins. Zwei.").absender[0].meldungen[0];

  fireEvent.click(
    screen.getByRole("link", { name: (name) => name.startsWith(titel) }),
  );
  expect(markiere.mock.calls).toEqual([[link, true]]);
  fireEvent.click(screen.getByText("Zum Artikel ↗"));
  expect(markiere.mock.calls).toEqual([
    [link, true],
    [link, true],
  ]);
});

test("Aufklappen markiert als gelesen, Zuklappen nicht", () => {
  render(
    <KiNewsAnsicht
      markiere={markiere}
      daten={mitZusammenfassung("Eins. Zwei.")}
    />,
  );
  fireEvent.click(
    screen.getByRole("button", { name: "KI-Zusammenfassung aufklappen" }),
  );
  expect(markiere).toHaveBeenCalledTimes(1);
  fireEvent.click(
    screen.getByRole("button", { name: "KI-Zusammenfassung zuklappen" }),
  );
  expect(markiere).toHaveBeenCalledTimes(1);
});

test("der Kreis hakt eine Meldung ab, ohne sie zu öffnen", () => {
  render(<KiNewsAnsicht markiere={markiere} daten={DATEN} />);
  const kreis = screen.getByRole("button", {
    name: "Gelesen: Introducing Claude for Financial Services",
  });

  expect(kreis.getAttribute("aria-pressed")).toBe("false");
  fireEvent.click(kreis);
  expect(markiere.mock.calls).toEqual([
    ["https://www.anthropic.com/news/claude", true],
  ]);
});

test("eine gelesene Meldung ist blasser, ohne „Neu“, und der Kreis macht es rückgängig", () => {
  const [erste, zweite] = ANTHROPIC.meldungen;
  render(
    <KiNewsAnsicht
      markiere={markiere}
      daten={{
        art: "ki-news",
        absender: [
          { ...ANTHROPIC, meldungen: [{ ...erste, gelesen: true }, zweite] },
        ],
      }}
    />,
  );
  const link = screen.getByRole("link", { name: /Introducing Claude/ });

  expect(within(link).queryByText("Neu")).toBeNull();
  expect(within(link).getByRole("heading").className).toContain(
    "text-gedaempft",
  );
  // Schon gelesen: Öffnen speichert nicht noch einmal.
  fireEvent.click(link);
  expect(markiere).not.toHaveBeenCalled();
  const kreis = screen.getByRole("button", { name: /^Gelesen: Introducing/ });
  expect(kreis.getAttribute("aria-pressed")).toBe("true");
  fireEvent.click(kreis);
  expect(markiere.mock.calls).toEqual([[erste.link, false]]);
});
