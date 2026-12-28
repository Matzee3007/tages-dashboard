---
titel: Nächste Session
status: aktiv
erstellt: 2026-12-28
tags: [session, übergabe]
---

# Nächste Session

Stand vom 2026-12-28. Gehört zu [[projects/tages-dashboard/docs/Projektvision|Projektvision]], letztes Journal:
[[projects/tages-dashboard/docs/journal/Lernjournal 2026-12-28 - Dependabot und NFL-Playoffs|Lernjournal 2026-12-28 - Dependabot und NFL-Playoffs]].

## Stand bei Sessionende

- **Branch:** `main` (nach dem Merge von PR #140, Journal und Übergabe)
- **Offene PRs:** keine
- **Nicht committet:** nichts
- **Supabase:** gehostet, kein lokaler Container (so gewollt)
- **Docker Desktop:** läuft nicht. Damit läuft auch der Container `zusammenfassen` nicht: keine neuen Zusammenfassungen und Spielberichte,
  bis Docker wieder läuft.
- **Phase:** keine aktive.

## Vor dem Start

1. Claude Code im Projektordner starten:

   ```bash
   cd ~/claude-ecosystem/projects/tages-dashboard
   claude
   ```

   Erst eine neue Session lädt die Stack-Pakete `web-ts` und `supabase` (PR #137).

2. Sollen Zusammenfassungen und Spielberichte laufen: Docker Desktop öffnen, dann

   ```bash
   docker compose up -d --build
   ```

   baut den Container `zusammenfassen` mit den neuen Paketversionen und Absendern neu und startet ihn (ADR 0010, ADR 0013).

## Wartet auf dich

- [ ] KI-News ansehen (blockiert: nichts)
  - Ort: Dashboard, KI-News, Knopf ↻
  - Erwartet: „TLDR AI“ in Gelbgrün, bei „Claude Updates“ einzelne Einträge von `claude.com/changelog`
- [ ] NFL in Woche 18 abnehmen, ab dem 6. Januar 2027 (blockiert: nichts)
  - Ort: Reiter Sport, NFL
  - Erwartet: „Woche 18“, echte Uhrzeiten oder „offen“, nie 06:00 bei allen Partien
- [ ] NFL-Playoffs abnehmen, ab dem 13. Januar 2027 (blockiert:
  [[projects/tages-dashboard/docs/plaene/2026-12-28-nfl-playoffs|Plan NFL-Playoffs]], Aufgabe 4 Schritt 4)
  - Ort: Reiter Sport, NFL
  - Erwartet: „Wild Card“ mit den Partien oder dem Satz „6 Partien stehen noch nicht fest“, in der Liste links eine zweite Zeile

## Womit es weitergeht

1. **Zuerst fragen, was als Nächstes ansteht.** Es gibt keine geplante nächste Phase. Vorschläge:
   - **Neue Phase 4 aus „Später“** in der Projektvision wählen, z. B. weitere Wettbewerbe (DFB-Pokal, FA Cup), „als gelesen markieren“
     bei den KI-News, Push-Benachrichtigungen, Offline-Daten, Einstellungsseite. Dann mit `/grill-with-docs` klären.
   - **Schritte wieder aufnehmen**, falls eine eigene Domain in Frage kommt (eigenes ADR, Ausnahme von „Erst gratis“). Das Google-Cloud-
     Projekt `tages-dashboard` liegt im Testmodus bereit.
   - **Software-Factory-Pilot** (ADR 0027 im Ecosystem): Plan `~/claude-ecosystem/docs/plaene/2026-11-23-software-factory.md`.
     Koordinator ist eine Session in diesem Ordner, höchstens 2 Orca-Worker, Merge nur durch dich. Seit 2026-12-08 der erste
     Bauabschnitt des Orchestrators (ADR 0036 im Ecosystem): Mit Aufgabe 1 beginnen (Label `factory`, Issue-Vorlage, drei Pilot-Issues).
   - Grenzen und Nutzungsbedingungen von Jolpica nachlesen (Annahme 4/s, 500/Std.), z. B. mit dem Agent `quellen-leser`.
2. **Stack-Pakete prüfen:** Bei der ersten Änderung an einer `.ts`-Datei muss „Prettier und ESLint prüfen die Datei …“ erscheinen.
3. **Ungefragte Entscheidungen bestätigen** (Journal vom 2026-12-28): Farbe von TLDR AI, Text der Kurzzeile und Knopf „Ganze Runde“,
   Review von #137 auf `low`.
4. Am Start einer neuen Phase `docs/Tools für später.md` prüfen.

Parkplatz mit Termin:

- **K.-o.-Phase der Champions League** (Projektvision, Offene Fragen): aufgreifen, wenn die Ligaphase endet (27. Januar 2027).

Bekannte offene Punkte, ohne Eile:

- Beobachten, ob die KI-News-Kachel mit 15 Absendern unter 8 Sekunden bleibt (am 2026-12-28 vom Mac aus rund 1,5 s).
- Hausfarben und Zonenfarben sind nicht mit den offiziellen Farben abgeglichen.
- Fund 6 aus dem Review von PR #81 (Tag je Partie beim Sortieren nur einmal berechnen) bewusst nicht behoben.
- Fehlversuche bei Spielberichten begrenzen: geparkt (Journal vom 2026-11-27).
- Wird ein Test wieder zufällig rot: vor dem nächsten Lauf Testname und Fehlermeldung aus `checks.sh` sichern (Journal vom 2026-11-19,
  Nachtrag).

## Passende Skills

- `grill-with-docs`: eine neue Phase klären, bevor ein Plan entsteht
- `plan-schreiben`: Plan der neuen Phase nach Mock und Befragung
