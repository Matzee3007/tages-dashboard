// @vitest-environment node
import { expect, test } from "vitest";
import { leseSeite } from "@/lib/kacheln/ki-news/seiten";

const URL_NEWS = "https://www.anthropic.com/news";

// Gekürzt nach dem Aufbau von anthropic.com am 2026-11-07: bei News umschließt der Link die Überschrift,
// bei Research liegt er in ihr, das Datum steht mal davor, mal danach.
const zeile = (inhalt: string) => `<li data-listing-row="x">${inhalt}</li>`;

const NEWS_ZEILE = zeile(
  `<div><a href="/news/2026-us-midterms"><span><span><h3>Preparing for the 2026 US midterms</h3></span></span></a></div>` +
    `<div><a href="/news/safeguards">Safeguards</a></div><div><time>Oct 14, 2026</time></div>`,
);

const RESEARCH_ZEILE = zeile(
  `<header><p><a href="/science">Science</a></p><time>Nov 6, 2026</time></header>` +
    `<div><h3 data-component="Headline"><a href="/research/teaching-ai">Teaching AI to build scientific models</a></h3></div>`,
);

const seite = (...zeilen: string[]) =>
  `<html><body><ul>${zeilen.join("")}</ul></body></html>`;

test("liest Titel, Link und Datum jeder Zeile einer Anthropic-Seite", () => {
  expect(
    leseSeite("anthropic", seite(NEWS_ZEILE, RESEARCH_ZEILE), URL_NEWS),
  ).toEqual([
    {
      titel: "Preparing for the 2026 US midterms",
      link: "https://www.anthropic.com/news/2026-us-midterms",
      zeit: "2026-10-14T00:00:00.000Z",
      nurDatum: true,
    },
    {
      titel: "Teaching AI to build scientific models",
      link: "https://www.anthropic.com/research/teaching-ai",
      zeit: "2026-11-06T00:00:00.000Z",
      nurDatum: true,
    },
  ]);
});

test("nimmt den Link an der Überschrift, nicht den Kategorie-Link", () => {
  const links = leseSeite(
    "anthropic",
    seite(NEWS_ZEILE, RESEARCH_ZEILE),
    URL_NEWS,
  ).map((meldung) => meldung.link);
  expect(links).toEqual([
    "https://www.anthropic.com/news/2026-us-midterms",
    "https://www.anthropic.com/research/teaching-ai",
  ]);
});

test("macht relative Links absolut, auch auf einer Unterseite", () => {
  const html = seite(
    zeile(`<h3><a href="/research/x">X</a></h3><time>Nov 6, 2026</time>`),
  );
  const [meldung] = leseSeite(
    "anthropic",
    html,
    "https://www.anthropic.com/research/team/frontier-red-team",
  );
  expect(meldung.link).toBe("https://www.anthropic.com/research/x");
});

test("liest das Datum als 00:00 UTC, kurze und lange Monatsnamen", () => {
  const html = seite(
    zeile(`<h3><a href="/a">A</a></h3><time>Nov 6, 2026</time>`),
    zeile(`<h3><a href="/b">B</a></h3><time>November 6, 2026</time>`),
  );
  expect(
    leseSeite("anthropic", html, URL_NEWS).map((meldung) => meldung.zeit),
  ).toEqual(["2026-11-06T00:00:00.000Z", "2026-11-06T00:00:00.000Z"]);
});

test("dekodiert Zeichen im Titel und zieht Leerraum zusammen", () => {
  const html = seite(
    zeile(
      `<h3><a href="/a">Anthropic&#x27;s\n   plan &amp; more</a></h3><time>Nov 6, 2026</time>`,
    ),
  );
  expect(leseSeite("anthropic", html, URL_NEWS)[0].titel).toBe(
    "Anthropic's plan & more",
  );
});

test("lässt Einträge ohne Web-Link oder ohne Datum weg", () => {
  const html = seite(
    zeile(
      `<h3><a href="javascript:alert(1)">Böse</a></h3><time>Nov 6, 2026</time>`,
    ),
    zeile(`<h3><a href="/bald">Bald</a></h3><time>bald</time>`),
    zeile(`<h3><a href="/leer"> </a></h3><time>Nov 6, 2026</time>`),
    zeile(`<h3><a href="/gut">Gut</a></h3><time>Nov 6, 2026</time>`),
  );
  expect(
    leseSeite("anthropic", html, URL_NEWS).map((meldung) => meldung.titel),
  ).toEqual(["Gut"]);
});

test("nimmt nur Links mit href aus der eigenen Zeile", () => {
  const html =
    `<html><body><a href="/alles"><ul>` +
    zeile(`<h3>Ohne Link</h3><time>Nov 6, 2026</time>`) +
    zeile(`<h3><a href="/b">B</a></h3><time>Nov 6, 2026</time>`) +
    `</ul></a></body></html>`;
  expect(
    leseSeite("anthropic", html, URL_NEWS).map((meldung) => meldung.link),
  ).toEqual(["https://www.anthropic.com/b"]);
});

test("verwirft unmögliche Tage und Wörter, die nur wie ein Monat beginnen", () => {
  const html = seite(
    zeile(`<h3><a href="/a">A</a></h3><time>Feb 31, 2026</time>`),
    zeile(`<h3><a href="/b">B</a></h3><time>Nov 0, 2026</time>`),
    zeile(`<h3><a href="/c">C</a></h3><time>Mayor 5, 2026</time>`),
    zeile(`<h3><a href="/d">D</a></h3><time>Dec 31, 2026</time>`),
  );
  expect(
    leseSeite("anthropic", html, URL_NEWS).map((meldung) => meldung.titel),
  ).toEqual(["D"]);
});

test("versteht Sept, Punkt nach dem Monat und geschützte Leerzeichen", () => {
  const html = seite(
    zeile(`<h3><a href="/a">A</a></h3><time>Sept 22, 2026</time>`),
    zeile(`<h3><a href="/b">B</a></h3><time>Sep. 22, 2026</time>`),
    zeile(`<h3><a href="/c">C</a></h3><time>Sep&nbsp;22,&nbsp;2026</time>`),
  );
  expect(
    leseSeite("anthropic", html, URL_NEWS).map((meldung) => meldung.zeit),
  ).toEqual([
    "2026-09-22T00:00:00.000Z",
    "2026-09-22T00:00:00.000Z",
    "2026-09-22T00:00:00.000Z",
  ]);
});

test("wirft, wenn die Seite keine Meldung enthält", () => {
  expect(() =>
    leseSeite(
      "anthropic",
      "<html><body><p>Neu gestaltet</p></body></html>",
      URL_NEWS,
    ),
  ).toThrow("Keine Meldung auf der Seite gefunden");
});

const URL_ARTIKEL = "https://claude.com/resources/articles";

test("liest Karten von claude.com mit Datum und Titel im Link", () => {
  const html =
    `<html><body><div><a href="/resources/articles/message-threads"><div><span>Article</span>` +
    `<span>Nov 2, 2026</span></div><div><h3>Make long-running agents faster with message threads</h3></div></a>` +
    `<a href="/resources">Resources</a></div></body></html>`;
  expect(leseSeite("claude-artikel", html, URL_ARTIKEL)).toEqual([
    {
      titel: "Make long-running agents faster with message threads",
      link: "https://claude.com/resources/articles/message-threads",
      zeit: "2026-11-02T00:00:00.000Z",
      nurDatum: true,
    },
  ]);
});

test("wirft bei claude-artikel ohne Meldung", () => {
  const leer =
    "<html><body><article><p>Neu gestaltet</p></article></body></html>";
  expect(() => leseSeite("claude-artikel", leer, URL_ARTIKEL)).toThrow(
    "Keine Meldung auf der Seite gefunden",
  );
});

// Seit node-html-parser 9.0.6 werden Attribute nach den HTML-Regeln für Attribute entschlüsselt.
test("entschlüsselt &amp; in Links wie ein Browser", () => {
  const html = seite(
    zeile(`<h3><a href="/news?a=1&amp;b=2">X</a></h3><time>Nov 6, 2026</time>`),
    zeile(`<h3><a href="/news?a=1&copy=2">Y</a></h3><time>Nov 6, 2026</time>`),
  );
  expect(
    leseSeite("anthropic", html, URL_NEWS).map((meldung) => meldung.link),
  ).toEqual([
    "https://www.anthropic.com/news?a=1&b=2",
    "https://www.anthropic.com/news?a=1&copy=2",
  ]);
});
