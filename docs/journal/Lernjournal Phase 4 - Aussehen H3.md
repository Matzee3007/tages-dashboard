---
titel: Lernjournal Phase 4 - Aussehen H3
status: abgeschlossen
phase: 4
erstellt: 2026-11-30
tags: [lernjournal, phase-4, aussehen, nextjs, tailwind, code-review, plan-pruefer, mock-bauer]
---

# Lernjournal Phase 4: Aussehen H3

Fortsetzung von [[projects/tages-dashboard/docs/journal/Lernjournal Phase 3 - Reiter, NFL und Formel 1|Lernjournal Phase 3 - Reiter, NFL und Formel 1]].
Gehört zu [[projects/tages-dashboard/docs/Projektvision|Projektvision]]. Session vom 2026-11-27 bis 2026-11-30, vor dem Start von Phase 4
– Schritte.

## Erledigt

- [x] Kritik des Entwicklers aufgenommen: Die UI wirkt „zu voll“, am stärksten am Mac. Vorbilder: Apple Sports und die Wetter-App.
- [x] Mock mit drei Varianten (`assets/mocks/2026-11-27-aussehen-h.html`), gewählt: H3 „Mischung“.
- [x] [[projects/tages-dashboard/docs/adr/0015-aussehen-h3|ADR 0015]] und [[projects/tages-dashboard/docs/plaene/2026-11-30-aussehen-h3|Plan]]
  geschrieben, umgesetzt in PR #103, Abnahme und Übergabe in PR #104.
- [x] Neue Farben mit Lichtschein, durchscheinende Flächen, Reiter als Umschalter im Kopf, Grundton `#0C0E12` auch in Manifest und Mac-App.
- [x] Reiter Sport als Liste der Wettbewerbe mit Kurzzeile und einem Wettbewerb im Detail (Mac), Liste und Detail nacheinander (iPhone).
- [x] „Heute“ mit großen Live-Kacheln, „Später und demnächst“, „Zuletzt“, „Mein Team · Tabellen“, höchstens 4 KI-News.
- [x] Detail mit großem Kopf und eigenen Flächen, nur der Tag von heute, kurze Tabelle mit Mein Team, Torschützen per Tipp.
- [x] `plan-pruefer` (NICHT ERFÜLLT, nachgebessert) und zwei Reviews auf Stufe `medium`, alle Funde behoben. 502 Tests grün.
- [x] Mac-App neu gebaut und in `/Applications` ersetzt (2026-12-01), Aussehen laut Entwickler „passt“.

## Entscheidungen

| Art | Entscheidung | Warum | Wer |
|---|---|---|---|
| Design | Aussehen H3, Reiter Sport als Liste mit Detail | [[projects/tages-dashboard/docs/adr/0015-aussehen-h3\|ADR 0015]] | Entwickler |
| Design | Orange wie bisher für Live, Mein Team und „neu“ | im Mock nicht zu viel | Entwickler |
| Design | iPhone: Liste → Detail mit „‹ Sport“, Startwahl „Live zuerst“ | wie in Apple-Apps üblich | Entwickler |
| Produkt | „Zuletzt“ in „Heute“ mit Ergebnissen der letzten 2 Tage | das Ergebnis von gestern fehlte sonst ([[projects/tages-dashboard/docs/adr/0015-aussehen-h3\|ADR 0015]], Nachtrag) | Entwickler |
| Technik | Vorhandene Farb-Token auf H3-Werte setzen statt neue Token | alle Ansichten übernehmen den Grundton sofort | ungefragt, bestätigt 2026-12-03 |
| Design | Torschützen per Tipp aufs Ergebnisfeld, nicht auf die ganze Zeile | der Knopf „Bericht“ steckt in der Zeile, ein Knopf im Knopf wäre ungültig | ungefragt, bestätigt 2026-12-03 |
| Design | KI-News behalten die Gliederung je Absender, am Mac zwei Spalten | der Mock zeigte diesen Reiter nicht | ungefragt, bestätigt 2026-12-03 |
| Design | Kurze Tabelle mit Platz 1 und Mein Team mit Nachbarn, Knopf „Mehr Plätze“ | Mein Team fehlte sonst (Review von PR #103) | ungefragt, bestätigt 2026-12-03 |
| Prüfen | Nach einem Review auf Stufe `low`, das nur 2 KB des Diffs sah, ein zweites auf `medium` | sonst wäre der nachgebesserte Stand ungeprüft gemergt worden | ungefragt, bestätigt 2026-12-03 |

## Befehle: Gegenproben

```bash
sed -i '' 's/^const MELDUNGEN = 4;/const MELDUNGEN = 5;/' lib/kacheln/heute.tsx && npm test -- __tests__/page.test.tsx
git checkout -- __tests__/page.test.tsx
```

- Gegenprobe: eine Grenze im Code kurz ändern, der passende Test muss rot werden, dann zurücksetzen. So zeigt sich, dass ein Test, der
  nach dem Code entstand, wirklich etwas prüft.
- `git checkout -- <datei>`: holt eine Datei aus dem letzten Commit zurück, hier nach einem kaputten Ersetzen per Skript.

## Neu gelernt

### Liste mit Detail

Am Mac stehen Liste und Detail nebeneinander, am iPhone nacheinander. Die Breite fragt `window.matchMedia("(min-width: 900px)")` ab, über
`useSyncExternalStore`, damit React bei einer Änderung neu zeichnet. Im Test ersetzt eine Attrappe `matchMedia`.

### `backdrop-filter`

Die durchscheinenden Flächen von H3 machen den Hintergrund dahinter unscharf. Wie das in Safari und der Mac-App (WebKit) aussieht, lässt
sich nur am Gerät prüfen.

### Container Queries

`@container` am Detail und `@[760px]:grid-cols-2` darin richten das Raster nach der Breite des Detail-Bereichs, nicht nach der des Fensters.
So passen Spieltag und Tabelle nebeneinander, sobald das Detail breit genug ist.

## Fehler und Lösungen

### `SyntaxError: Declaration or statement expected. (534:3)`

- **Wo:** `__tests__/page.test.tsx` nach einem Ersetzen per Python-Skript.
- **Ursache:** Das Skript suchte das erste Vorkommen von `within(demnaechst)`, das in einem älteren Test stand, und schnitt bis zu einem
  späteren `]);`. Dabei verschwanden mehrere Tests.
- **Lösung:** `git checkout -- __tests__/page.test.tsx`, dann die Änderungen mit eindeutigen Ankern neu eintragen.
- **Prüfen:** `git diff --stat __tests__/page.test.tsx` zeigt nur Einfügungen, die Zahl der Tests steigt.

### `error TS1381: Unexpected token. Did you mean {'}'} or &rbrace;?`

- **Wo:** `lib/kacheln/nfl/ansicht.tsx` beim Umstellen auf die gemeinsame Tagesliste.
- **Ursache:** Das Ersetzen endete an der inneren `))}` der Partienliste statt an der äußeren.
- **Lösung:** die übrig gebliebenen Zeilen `</div>` und `))}` von Hand entfernt.
- **Prüfen:** `npm run typecheck` ohne Fehler.

## Aus dem Chat

-

## Offene Fragen

-

## Nächste Schritte

1. Live-Abnahmen nachtragen: Formel 1 in Katar, NFL mit laufender Partie (Pläne Formel 1 und NFL).
2. Phase 4 – Schritte beginnen, vorher fragen, ob etwas anderes ansteht.
