import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { merkeGelesen } from "@/lib/kacheln/abruf";
import { useGelesen } from "@/lib/kacheln/ki-news/use-gelesen";

vi.mock("@/lib/kacheln/abruf", () => ({ merkeGelesen: vi.fn() }));

const LINK = "https://example.org/1";
let antworten: ((gespeichert: boolean) => void)[];

beforeEach(() => {
  antworten = [];
  vi.mocked(merkeGelesen).mockReset();
  vi.mocked(merkeGelesen).mockImplementation(
    () => new Promise((fertig) => antworten.push(fertig)),
  );
});

afterEach(cleanup);

function start() {
  const { result } = renderHook(() => useGelesen());
  return {
    klicke: (gelesen: boolean) =>
      // Ohne Rückgabe: act würde sonst auf das Speichern warten, das der Test erst später beantwortet.
      act(() => {
        result.current.markiere(LINK, gelesen);
      }),
    antworte: (nr: number, gespeichert: boolean) =>
      act(async () => antworten[nr](gespeichert)),
    // Eine Abfrage des Servers: beginnt jetzt, die Antwort kommt mit dem Aufruf des Ergebnisses.
    abfrage: () => {
      const beginn = result.current.beginneAbfrage();
      return () => act(() => result.current.serverGilt(beginn));
    },
    // undefined: Es gilt der Stand des Servers.
    zeigt: () => result.current.klicks[LINK]?.gelesen,
  };
}

test("je Meldung läuft nur eine Speicherung, danach der letzte Wunsch", async () => {
  const { klicke, antworte, zeigt } = start();
  klicke(true);
  klicke(false);

  expect(vi.mocked(merkeGelesen).mock.calls).toEqual([[LINK, true]]);
  expect(zeigt()).toBe(false);
  await antworte(0, true);
  expect(vi.mocked(merkeGelesen).mock.calls).toEqual([
    [LINK, true],
    [LINK, false],
  ]);
  await antworte(1, true);
  expect(zeigt()).toBe(false);
});

test("nach dem Speichern gilt die nächste Abfrage, auch mit anderem Stand", async () => {
  const { klicke, antworte, abfrage, zeigt } = start();
  klicke(true);
  const vorher = abfrage();
  await antworte(0, true);

  // Begann vor dem Ende des Speicherns, kennt den Klick also vielleicht nicht.
  vorher();
  expect(zeigt()).toBe(true);
  abfrage()();
  expect(zeigt()).toBeUndefined();
});

test("solange gespeichert wird, überschreibt keine Abfrage den Klick", () => {
  const { klicke, abfrage, zeigt } = start();
  klicke(true);
  abfrage()();
  expect(zeigt()).toBe(true);
});

test("scheitert das Zurücknehmen, gilt der zuletzt gespeicherte Stand", async () => {
  const { klicke, antworte, zeigt } = start();
  klicke(true);
  await antworte(0, true);
  klicke(false);
  expect(zeigt()).toBe(false);
  await antworte(1, false);
  expect(zeigt()).toBe(true);
});

test("scheitert der erste Klick, gilt wieder der Server", async () => {
  const { klicke, antworte, zeigt } = start();
  klicke(true);
  await antworte(0, false);
  expect(zeigt()).toBeUndefined();
});

test("eine gescheiterte ältere Anfrage löscht den späteren Klick nicht", async () => {
  const { klicke, antworte, zeigt } = start();
  klicke(true);
  klicke(false);
  klicke(true);
  await antworte(0, false);

  // Der letzte Wunsch wird noch einmal versucht, weil nach dem Senden weitere Klicks kamen.
  expect(merkeGelesen).toHaveBeenCalledTimes(2);
  expect(zeigt()).toBe(true);
  await antworte(1, true);
  expect(zeigt()).toBe(true);
});
