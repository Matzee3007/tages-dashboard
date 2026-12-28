---
titel: "Plan: NFL-Playoffs"
status: aktiv
erstellt: 2026-12-28
tags: [plan, sport, nfl, playoffs]
---

# Plan: NFL-Playoffs

**Ziel:** Die NFL-Kachel zeigt nach Woche 18 die Runden der Playoffs von Wild Card bis Super Bowl, ohne falsche Uhrzeiten und ohne
Platzhalter-Teams.

**Vorgehen:** Der Kalender von ESPN nennt die Runden schon (`Postseason`). Sie hängen als weitere Wochen hinter Woche 18, die Regel zur
Wochenwahl gilt unverändert. Neu sind nur der Titel je Runde, ein Satz für offene Partien und „offen“ statt einer Uhrzeit, die ESPN noch nicht
kennt.

**Technik:** vorhandener Code in `lib/kacheln/nfl/`, Vitest, Testing Library. Keine neue Abhängigkeit.

**Anforderung:** Parkplatz „Playoffs der NFL“ in [[projects/tages-dashboard/docs/Projektvision|Projektvision]]. Entscheidungen im Gespräch am
2026-12-28: Die Tabellen NFC West und NFC bleiben stehen (kein Turnierbaum), Partien mit offenen Teams ersetzt ein Satz.

**Versuch:** Liefert ESPN die Runden mit derselben Adresse? **Trägt** (2026-12-28, vom Mac aus): `?week=<n>&seasontype=3` mit Status 200 für
die Runden 1–4 dieser Saison und für alle Runden der Vorsaison samt Ergebnissen.

**Termin:** in `main` vor dem 13. Januar 2027 (Beginn Wild Card), besser vor dem 6. Januar (Beginn Woche 18, wegen Aufgabe 1).

## Feste Vorgaben

- Adresse einer Runde: `https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard?week=<n>&seasontype=3`.
- Kalender: Eintrag `Postseason` neben `Regular Season`, je Runde `value`, `label`, `startDate`, `endDate`. Diese Saison: 1 Wild Card,
  2 Divisional Round, 3 Conference Championships, 4 Super Bowl. Fehlt `Postseason`, läuft die Kachel mit der Regular Season weiter.
- Titel: `Woche <n>` wie bisher, in den Playoffs das `label` von ESPN.
- Offenes Team: `team.id` ist negativ (`-1`, `-2`). Eine Partie mit mindestens einem offenen Team ist offen.
- Offene Uhrzeit: `competitions[0].timeValid === false`. Das Datum stimmt, die Zeit (05:00 UTC) ist ein Platzhalter.
- Satz: `1 Partie steht noch nicht fest`, sonst `<n> Partien stehen noch nicht fest`. Uhrzeit-Ersatz: `offen`.
- Speicher, Zeitlimit (2 s je Abruf) und Etikett `nfl` bleiben, es kommt kein Abruf dazu.

## Prüf-Schwerpunkte

- Mittwoch nach dem Montagsspiel der Wild Card, die nächste Runde hat nur Platzhalter: Die Wild Card bleibt bis Mitternacht → Aufgabe 2.
- Partie steht fest, Uhrzeit nicht, es ist nach 06:00 am Spieltag: Sie gilt als „vorher“, nicht als laufend → Aufgabe 1.
- Seahawks ohne Partie (Freilos als Seed 1, ausgeschieden): „Heute“ zeigt nur den Chip, keinen leeren Eintrag → Aufgabe 3.
- Nach dem Super Bowl: Er bleibt stehen, bis ESPN den neuen Kalender liefert → Aufgabe 2.
- ESPN fällt aus oder antwortet zu langsam: wie bisher, bestehende Tests in `__tests__/nfl-laden.test.ts` bleiben grün.
- Unsichtbare Anforderungen: keine neue, die Kachel läuft über `GET /api/kacheln` hinter dem Login.

## Fremde Dienste

| Dienst | Timeout | Bei Ausfall | Grenze des Tarifs | Wiederholung | Bedingungen |
|---|---|---|---|---|---|
| ESPN (inoffiziell) | 2 s je Abruf, 8 s je Kachel | Kachel im Fehler mit letztem Stand | keine bekannt, nicht mehr Abrufe als bisher | nur lesend, sicher | inoffiziell, wie ADR 0009 hingenommen |

## Dateien

| Datei | Änderung |
|---|---|
| `lib/kacheln/fussball/typen.ts` | `Partie` bekommt `zeitOffen?: true` |
| `lib/kacheln/nfl/espn.ts` | Runden aus dem Kalender, offene Teams und Uhrzeiten lesen |
| `lib/kacheln/nfl/woche.ts` | Regel arbeitet mit der Reihenfolge der Liste statt mit `nummer - 1` |
| `lib/kacheln/nfl/laden.ts`, `lib/kacheln/nfl/typen.ts` | Titel der Runde, `offen` in `NflDaten` |
| `lib/kacheln/nfl/ansicht.tsx` | Satz für offene Partien |
| `lib/kacheln/fussball/ansicht.tsx`, `lib/kacheln/heute.tsx`, `lib/kacheln/kurzzeile.ts` | „offen“ statt Uhrzeit bei `zeitOffen` |
| `__tests__/fixtures/nfl-playoffs.json` (neu) | gekürzte echte Antwort: Kalender dieser Saison, Wild Card mit Platzhaltern |

## Aufgaben

### Aufgabe 1: Runden, offene Teams und offene Uhrzeiten lesen

**Dateien:** Ändern `lib/kacheln/fussball/typen.ts`, `lib/kacheln/nfl/espn.ts`. Neu `__tests__/fixtures/nfl-playoffs.json`. Test
`__tests__/nfl-espn.test.ts`.

**Schnittstellen:** Liefert

```ts
export type Woche = { nummer: number; art: 2 | 3; titel: string; start: string; ende: string }; // art: seasontype von ESPN
export function leseWochen(json: unknown): Woche[]; // Regular Season, danach die Runden der Playoffs
export function leseWoche(json: unknown, jetzt: Date): { partien: Partie[]; spielfrei: TeamStand[]; offen: string[] };
// offen: das Datum (ISO) jeder Partie mit offenem Team, sie fehlt in partien
NFL_ADRESSEN.woche: (woche: Pick<Woche, "nummer" | "art">) => string;
```

- [x] **Schritt 1: Fehlschlagende Tests**
  - `leseWochen(playoffs)` hat 22 Einträge, `[17]` hat `titel: "Woche 18"`, `[18]` ist
    `{ nummer: 1, art: 3, titel: "Wild Card", start: "2027-01-13T08:00Z", ende: "2027-01-20T07:59Z" }`, `[21].titel` ist `"Super Bowl"`.
  - Kalender ohne `Postseason` liefert nur die Regular Season.
  - `leseWoche(playoffs, …)`: `partien` ist `[]`, `offen` hat 6 Einträge, der erste `"2027-01-16T05:00Z"`.
  - Nur ein Team offen (`id: "-2"`): Die Partie steht in `offen`, nicht in `partien`.
  - Beide Teams bekannt, `timeValid: false`, `state: "pre"`, `jetzt` zwei Stunden nach dem Platzhalter: `status: "vorher"`, `zeitOffen: true`.
    Mit `timeValid: true` fehlt `zeitOffen`, und der Status ist wie bisher `"laeuft"`.
- [x] **Schritt 2:** `npx vitest run __tests__/nfl-espn.test.ts` → rot
- [x] **Schritt 3:** umsetzen
- [x] **Schritt 4:** derselbe Befehl → grün
- [x] **Schritt 5:** `bash checks.sh`, Commit „Read NFL playoff rounds from ESPN“ (mit den Anpassungen aus Aufgabe 2, falls die Typen sonst nicht passen)

### Aufgabe 2: Runde wählen und laden

**Dateien:** Ändern `lib/kacheln/nfl/woche.ts`, `lib/kacheln/nfl/laden.ts`, `lib/kacheln/nfl/typen.ts`. Tests `__tests__/nfl-woche.test.ts`,
`__tests__/nfl-laden.test.ts`.

**Schnittstellen:** Nutzt `Woche` und `leseWoche` aus Aufgabe 1. Liefert

```ts
export function waehleWoche(wochen: Woche[], tageJeWoche: (woche: Woche) => string[] | undefined, jetzt: Date): Woche;
// NflDaten zusätzlich: offen: number; titel ist woche.titel
```

- [x] **Schritt 1: Fehlschlagende Tests** (Liste: 18 Wochen und 4 Runden, letzter Spieltag Woche 18 `2027-01-11`, Wild Card
      `2027-01-16` bis `2027-01-19`, Divisional Round ab `2027-01-23`)
  - `2027-01-13T11:00:00Z` → Wild Card; `2027-01-20T11:00:00Z` → Wild Card; `2027-01-20T23:30:00Z` → Divisional Round;
    `2027-02-20T12:00:00Z` → Super Bowl. Die bestehenden Fälle der Regular Season bleiben, jetzt mit `Woche` als Ergebnis.
  - `ladeNfl` am `2027-01-14T12:00:00Z` mit dem Fixture: `titel: "Wild Card"`, `partien: []`, `offen: 6`,
    `tage: ["2027-01-16", "2027-01-17", "2027-01-18"]`, Tabellen vorhanden, abgerufen wird `week=1&seasontype=3`.
  - `ladeNfl` am `2027-01-20T11:00:00Z`, Divisional Round nur mit Platzhaltern: `titel` ist `"Wild Card"`.
- [x] **Schritt 2:** `npx vitest run __tests__/nfl-woche.test.ts __tests__/nfl-laden.test.ts` → rot
- [x] **Schritt 3:** umsetzen. Die Tage einer Runde zählen offene Partien mit, sonst greift die Mitternachts-Regel bei Platzhaltern nicht.
- [x] **Schritt 4:** derselbe Befehl → grün
- [x] **Schritt 5:** `bash checks.sh`, Commit „Show NFL playoff rounds“

### Aufgabe 3: Anzeige

**Dateien:** Ändern `lib/kacheln/nfl/ansicht.tsx`, `lib/kacheln/fussball/ansicht.tsx`, `lib/kacheln/heute.tsx`, `lib/kacheln/kurzzeile.ts`. Tests
`__tests__/nfl-ansicht.test.tsx`, `__tests__/nfl-kurz.test.ts` und die bestehenden Tests zu „Heute“ und Kurzzeile.

**Schnittstellen:** Nutzt `NflDaten.offen` und `Partie.zeitOffen`.

- [x] **Schritt 1: Fehlschlagende Tests**
  - Überschrift `Wild Card · …` mit den Tagen; bei `offen: 6` und ohne Partien der Satz `6 Partien stehen noch nicht fest`, bei `offen: 1`
    `1 Partie steht noch nicht fest`, bei `offen: 0` kein Satz.
  - Partie mit `zeitOffen`: In der Kachel, in „Heute“ und in der Kurzzeile steht keine Uhrzeit `06:00`, in Kachel und „Heute“ dafür `offen`,
    der Tag bleibt.
  - `nflKurz` ohne Partie der Seahawks und ohne Bye: `partie: null`, der Chip bleibt.
- [x] **Schritt 2:** `npx vitest run __tests__/nfl-ansicht.test.tsx __tests__/nfl-kurz.test.ts` → rot
- [x] **Schritt 3:** umsetzen. Der Satz sieht aus wie die Zeile „Spielfrei“ (klein, gedämpft), keine neue Oberfläche.
- [x] **Schritt 4:** derselbe Befehl → grün
- [x] **Schritt 5:** `bash checks.sh`, Commit „Show open NFL games and times“

### Aufgabe 4: Doku, Prüfung, PR und Abnahme

- [x] **Schritt 1:** `docs/tools/ESPN.md` (Playoffs, `timeValid`, Platzhalter-Teams, Pro Bowl), Glossar (Runde), Projektvision (Parkplatz auflösen,
      Entscheidungen vom 2026-12-28).
- [x] **Schritt 2:** gegen ESPN laden: `ladeNfl` für den 7. und den 14. Januar 2027, Ausgabe im PR nennen.
- [x] **Schritt 3:** `plan-pruefer`, PR, `/code-review low`, Funde mit dem Entwickler, Merge.
- [ ] **Schritt 4: Abnahme durch den Entwickler** live ab dem 13. Januar (Wild Card), Ergebnis hier eintragen, dann `status: abgeschlossen`.

Ergebnis 2026-12-28: `/code-review low` ohne Funde, `plan-pruefer` erfüllt. Sein Hinweis ist behoben: Hat eine Runde nur offene Partien, nennt
die Kurzzeile im Reiter Sport Runde und Tage („Wild Card · Sa 16. – Mo 18. Januar“), vorher fehlte sie. Der Knopf heißt in den Playoffs
„Ganze Runde“.
