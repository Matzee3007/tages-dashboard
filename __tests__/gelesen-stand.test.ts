import { expect, test } from "vitest";
import { behalteGelesen, mitKlicks } from "@/lib/kacheln/ki-news/gelesen-stand";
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
    { [LINK]: { gelesen: true, seit: null } },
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
    { [LINK]: { gelesen: false, seit: null } },
  );

  expect(meldungen(ergebnis)).toEqual([meldung(LINK), meldung(ANDERER, true)]);
});

const FORMEL_1: KachelAnzeige = {
  id: "formel-1",
  titel: "Formel 1",
  aussehen,
  daten: {
    art: "formel-1",
    rennen: {
      saison: 2026,
      runde: 23,
      name: "Großer Preis von Abu Dhabi",
      ort: "Yas Marina",
      sessions: [],
    },
    letzteRunde: 23,
    winterpause: true,
    ergebnis: null,
    fahrer: null,
    teams: null,
    wertungNachRunde: null,
    saisonstart: null,
  },
  stand: null,
  fehler: false,
};

test("andere Kachel-Arten und Kacheln ohne Daten bleiben gleich", () => {
  const kacheln = [FORMEL_1, OHNE_DATEN];
  expect(mitKlicks(kacheln, { [LINK]: { gelesen: true, seit: null } })).toEqual(
    kacheln,
  );
});

test("konnte der Server Gelesenes nicht lesen, bleibt der letzte bekannte Stand", () => {
  const bisher = [
    kiNews(absender("A", [meldung(LINK, true), meldung(ANDERER)])),
  ];
  const neu = kiNews(absender("A", [meldung(LINK), meldung(ANDERER)]));
  if (neu.daten?.art !== "ki-news") throw new Error("falsche Art");
  const unbekannt: KachelAnzeige = {
    ...neu,
    daten: { ...neu.daten, gelesenUnbekannt: true },
  };

  expect(meldungen(behalteGelesen(bisher, [unbekannt])[0])).toEqual([
    meldung(LINK, true),
    meldung(ANDERER),
  ]);
  // Konnte er lesen, gilt sein Stand, auch wenn ein anderes Gerät die Markierung entfernt hat.
  expect(meldungen(behalteGelesen(bisher, [neu])[0])).toEqual([
    meldung(LINK),
    meldung(ANDERER),
  ]);
});
