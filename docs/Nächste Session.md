---
titel: Nächste Session
status: aktiv
erstellt: 2026-12-29
tags: [session, übergabe]
---

# Nächste Session

Stand vom 2026-12-29. Gehört zu [[projects/tages-dashboard/docs/Projektvision|Projektvision]], letztes Journal:
[[projects/tages-dashboard/docs/journal/Lernjournal Phase 5 - Pokale|Lernjournal Phase 5 - Pokale]].

## Stand bei Sessionende

- **Branch:** `main` (nach dem Merge von PR #145, Journal und Übergabe)
- **Offene PRs:** keine
- **Nicht committet:** nichts
- **Supabase:** gehostet, kein lokaler Container (so gewollt)
- **Docker Desktop:** läuft nicht. Damit läuft auch der Container `zusammenfassen` nicht: keine neuen Zusammenfassungen und Spielberichte,
  bis Docker wieder läuft.
- **Phase:** 5 „Pokale“ läuft. DFB-Pokal und FA Cup sind gemergt (PR #144), es fehlen die Abnahme und die K.-o.-Phase der Champions League.

## Vor dem Start

1. Claude Code im Projektordner starten:

   ```bash
   cd ~/claude-ecosystem/projects/tages-dashboard
   claude
   ```

2. Sollen Zusammenfassungen und Spielberichte laufen: Docker Desktop öffnen, dann

   ```bash
   docker compose up -d --build
   ```

   baut den Container `zusammenfassen` mit den neuen Paketversionen und Absendern neu und startet ihn (ADR 0010, ADR 0013).

## Wartet auf dich

- [ ] Login und Pokal-Kacheln in der veröffentlichten App ansehen (blockiert: nichts, prüft auch `supabase-js` aus PR #143)
  - Ort: Dashboard, ab- und wieder anmelden, Reiter Sport
  - Erwartet: Anmeldung klappt, „DFB-Pokal“ mit Turnierbaum und vier Viertelfinals, „FA Cup“ mit Strichbild und 32 Partien
- [ ] NFL in Woche 18 abnehmen, ab dem 6. Januar 2027 (blockiert: nichts)
  - Ort: Reiter Sport, NFL
  - Erwartet: „Woche 18“, echte Uhrzeiten oder „offen“, nie 06:00 bei allen Partien
- [ ] NFL-Playoffs abnehmen, ab dem 13. Januar 2027 (blockiert:
  [[projects/tages-dashboard/docs/plaene/2026-12-28-nfl-playoffs|Plan NFL-Playoffs]], Aufgabe 4 Schritt 4)
  - Ort: Reiter Sport, NFL
  - Erwartet: „Wild Card“ mit den Partien oder dem Satz „6 Partien stehen noch nicht fest“, in der Liste links eine zweite Zeile
- [ ] FA Cup abnehmen, 8. Januar 2027 ab 20:45 und 9. Januar (blockiert:
  [[projects/tages-dashboard/docs/plaene/2026-12-29-pokale|Plan Pokale]], Aufgabe 6)
  - Ort: „Heute“ und Reiter Sport, FA Cup
  - Erwartet: Bradford – Arsenal mit Stand, Minute und Torschützen, in „Jetzt live“ keine anderen FA-Cup-Partien. Am 9. Januar bleibt der
    Freitag offen, bis eine Partie läuft (so geplant).
- [ ] DFB-Pokal abnehmen, 3. Februar 2027 ab 20:45 (blockiert: Plan Pokale, Aufgabe 6)
  - Ort: „Heute“ und Reiter Sport, DFB-Pokal
  - Erwartet: Augsburg – Bayern live, danach das Ergebnis im Turnierbaum

## Womit es weitergeht

1. **Phase 5, letzter Schritt: K.-o.-Phase der Champions League** (Hin- und Rückspiel, keine Tabelle). Erst Mock und Befragung, dann ein eigener
   Plan. Die Ligaphase endet am 27. Januar 2027, der Schritt eilt also nicht. Runden und Turnierbaum liegen in `lib/kacheln/pokal/`.
   Ebenfalls möglich, solange die Phase auf die Termine wartet:
   - **Geparkte KI-Ideen** (Projektvision, Offene Fragen): „Frag meine News“ und ein Agent für die KI-News, falls die Zusammenfassungen
     zwei Wochen im Alltag gelaufen sind.
   - **Schritte wieder aufnehmen**, falls eine eigene Domain in Frage kommt (eigenes ADR, Ausnahme von „Erst gratis“). Das Google-Cloud-
     Projekt `tages-dashboard` liegt im Testmodus bereit.
   - **Software-Factory-Pilot** (ADR 0027 im Ecosystem): Plan `~/claude-ecosystem/docs/plaene/2026-11-23-software-factory.md`.
     Koordinator ist eine Session in diesem Ordner, höchstens 2 Orca-Worker, Merge nur durch dich. Seit 2026-12-08 der erste
     Bauabschnitt des Orchestrators (ADR 0036 im Ecosystem): Mit Aufgabe 1 beginnen (Label `factory`, Issue-Vorlage, drei Pilot-Issues).
   - Grenzen und Nutzungsbedingungen von Jolpica nachlesen (Annahme 4/s, 500/Std.), z. B. mit dem Agent `quellen-leser`.
2. **Stack-Pakete prüfen:** Bei der ersten Änderung an einer `.ts`-Datei muss „Prettier und ESLint prüfen die Datei …“ erscheinen.
3. **Entscheidung bestätigen** (Journal, „ungefragt“): Die Kacheln wurden einzeln statt in der App angesehen, und einige Tests liegen in
   `pokal-kurz.test.ts` statt in den Dateien aus dem Plan. Empfehlung: beides so lassen.

Bekannte offene Punkte, ohne Eile:

- Beobachten, ob die KI-News-Kachel mit 15 Absendern unter 8 Sekunden bleibt (am 2026-12-28 vom Mac aus rund 1,5 s).
- Hausfarben und Zonenfarben sind nicht mit den offiziellen Farben abgeglichen.
- Fund 6 aus dem Review von PR #81 (Tag je Partie beim Sortieren nur einmal berechnen) bewusst nicht behoben.
- Fehlversuche bei Spielberichten begrenzen: geparkt (Journal vom 2026-11-27).
- Wird ein Test wieder zufällig rot: vor dem nächsten Lauf Testname und Fehlermeldung aus `checks.sh` sichern (Journal vom 2026-11-19,
  Nachtrag).

## Passende Skills

- `plan-schreiben`: Plan für die K.-o.-Phase der Champions League nach Mock und Befragung
- `fehler-diagnose`: falls bei den Abnahmen live etwas nicht stimmt
