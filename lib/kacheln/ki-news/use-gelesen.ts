import { useCallback, useRef, useState } from "react";
import { merkeGelesen } from "@/lib/kacheln/abruf";
import type { Klicks, Markiere } from "@/lib/kacheln/ki-news/gelesen-stand";

// Klicks wirken sofort und werden je Meldung nacheinander gespeichert, damit keine ältere Anfrage eine neuere überholt.
export function useGelesen() {
  const [klicks, setKlicks] = useState<Klicks>({});
  // Links, die gerade gespeichert werden, mit dem letzten Wunsch. Jeder Klick legt ein neues Objekt an.
  const wuensche = useRef(new Map<string, { gelesen: boolean }>());
  const nummer = useRef(0);

  const markiere = useCallback<Markiere>(async (link, gelesen) => {
    setKlicks((bisher) => ({
      ...bisher,
      [link]: { ...bisher[link], gelesen, seit: null },
    }));
    const laeuft = wuensche.current.has(link);
    wuensche.current.set(link, { gelesen });
    if (laeuft) return;

    for (;;) {
      const gesendet = wuensche.current.get(link)!;
      const ok = await merkeGelesen(link, gesendet.gelesen);
      const wunsch = wuensche.current.get(link)!;
      if (ok) {
        setKlicks((bisher) => ({
          ...bisher,
          [link]: { ...bisher[link], gespeichert: gesendet.gelesen },
        }));
      }
      const fertig = ok
        ? wunsch.gelesen === gesendet.gelesen
        : wunsch === gesendet;
      if (!fertig) continue;

      wuensche.current.delete(link);
      const seit = ++nummer.current;
      setKlicks((bisher) => {
        const { [link]: klick, ...rest } = bisher;
        // Nie gespeichert: Es gilt wieder der Stand des Servers.
        if (klick.gespeichert === undefined) return rest;
        const { gespeichert } = klick;
        return { ...rest, [link]: { gelesen: gespeichert, gespeichert, seit } };
      });
      return;
    }
  }, []);

  const beginneAbfrage = useCallback(() => nummer.current, []);

  // Nach einer Abfrage, die Gelesenes kennt: Verwirft alle Klicks, die vor ihrem Beginn gespeichert waren.
  const serverGilt = useCallback((beginn: number) => {
    setKlicks((bisher) =>
      Object.fromEntries(
        Object.entries(bisher).filter(
          ([, { seit }]) => seit === null || seit > beginn,
        ),
      ),
    );
  }, []);

  return { klicks, markiere, beginneAbfrage, serverGilt };
}
