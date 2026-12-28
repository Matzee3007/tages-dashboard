import { expect, test } from "vitest";
import { mitKlicks, offeneKlicks } from "@/lib/kacheln/ki-news/gelesen-stand";
import type { KachelAnzeige } from "@/lib/kacheln/typen";

const LINK = "https://example.org/1";
const ANDERER = "https://example.org/2";
const aussehen = { farbe: "#8E99A8" };

const meldung = (link: string, gelesen?: true) => ({
  titel: link,
  link,
  zeit: "2026-12-28T10:00:00.000Z",
  ...(gelesen && { gelesen }),
});

const absender = (name: string, meldungen: ReturnType<typeof meldung>[]) => ({
  name,
  aussehen,
  meldungen,
  letzteMeldung: null,
  erreichbar: true,
});

const kiNews = (...liste: ReturnType<typeof absender>[]): KachelAnzeige => ({
  id: "ki-news",
  titel: "KI-News",
  aussehen,
  daten: { art: "ki-news", absender: liste },
  stand: null,
  fehler: false,
});

const OHNE_DATEN: KachelAnzeige = {
  id: "nfl",
  titel: "NFL",
  aussehen,
  daten: null,
  stand: null,
  fehler: true,
};

function meldungen(kachel: KachelAnzeige) {
  if (kachel.daten?.art !== "ki-news") throw new Error("falsche Art");
  return kachel.daten.absender.flatMap((eintrag) => eintrag.meldungen);
}

test("ein Klick gilt bei jedem Absender mit diesem Link", () => {
  const [ergebnis] = mitKlicks(
    [
      kiNews(
        absender("A", [meldung(LINK), meldung(ANDERER)]),
        absender("B", [meldung(LINK)]),
      ),
    ],
    { [LINK]: true },
  );

  expect(meldungen(ergebnis)).toEqual([
    meldung(LINK, true),
    meldung(ANDERER),
    meldung(LINK, true),
  ]);
});

test("rückgängig entfernt die Markierung des Servers", () => {
  const [ergebnis] = mitKlicks(
    [kiNews(absender("A", [meldung(LINK, true), meldung(ANDERER, true)]))],
    { [LINK]: false },
  );

  expect(meldungen(ergebnis)).toEqual([meldung(LINK), meldung(ANDERER, true)]);
});

test("Kacheln ohne Daten bleiben gleich", () => {
  expect(mitKlicks([OHNE_DATEN], { [LINK]: true })).toEqual([OHNE_DATEN]);
});

test("ein Klick bleibt offen, bis der Server denselben Stand liefert", () => {
  // LINK: Der Server ist noch auf dem alten Stand, z. B. weil die Abfrage vor dem Klick losging.
  const kacheln = [
    OHNE_DATEN,
    kiNews(absender("A", [meldung(LINK), meldung(ANDERER, true)])),
  ];

  expect(offeneKlicks(kacheln, { [LINK]: true, [ANDERER]: true })).toEqual({
    [LINK]: true,
  });
  expect(offeneKlicks(kacheln, { [LINK]: false, [ANDERER]: false })).toEqual({
    [ANDERER]: false,
  });
});
