---
titel: Nächste Session
status: aktiv
erstellt: 2026-12-03
tags: [session, übergabe]
---

# Nächste Session

Stand vom 2026-12-03. Gehört zu [[projects/tages-dashboard/docs/Projektvision|Projektvision]], letztes Journal:
[[projects/tages-dashboard/docs/journal/Lernjournal 2026-12-03 - Google Health und Restpunkte|Lernjournal 2026-12-03 - Google Health und Restpunkte]].

## Stand bei Sessionende

- **Branch:** `main` (nach dem Merge von PR #120, Journal und Übergabe)
- **Offene PRs:** keine
- **Nicht committet:** nichts
- **Supabase:** gehostet, kein lokaler Container (so gewollt)
- **Docker Desktop:** läuft nicht. Damit läuft auch der Container `zusammenfassen` nicht: keine neuen Zusammenfassungen und Spielberichte,
  bis Docker wieder läuft.
- **Phase:** keine aktive. Phase 4 – Schritte ist nach „Später“ verschoben, weil Google für die Health API eine eigene Domain verlangt
  ([[projects/tages-dashboard/docs/adr/0016-schritte-ueber-google-health-api|ADR 0016]], Nachtrag 2026-12-03).

## Vor dem Start

1. Claude Code im Projektordner starten:

   ```bash
   cd ~/claude-ecosystem/projects/tages-dashboard
   claude
   ```

2. Sollen Zusammenfassungen und Spielberichte laufen: Docker Desktop öffnen, dann

   ```bash
   docker compose up -d
   ```

   startet den Container `zusammenfassen` wieder, der alle 15 Minuten KI-News und Spielberichte erzeugt (ADR 0010, ADR 0013).

## KI-Radar

- [ ] 2026-12-03 Neue Feeds für die KI-News-Kachel: Der Radar im Ecosystem liest seit ADR 0033 zusätzlich Anthropic News/Engineering/Research (Olshansk/rss-feeds), heise KI, TLDR AI, Ben's Bites und GitHub Trending; entscheiden, ob die Kachel sie auch zeigen soll (https://github.com/Matzee3007/claude-ecosystem/pull/290)
- [ ] 2026-12-06 chrome-devtools-mcp einrichten: Claude sieht in der laufenden Web-App Konsole, Netzwerk, Performance-Traces und Barrierefreiheit; nur hier in `.mcp.json` mit fester Version statt `@latest` und `--isolated --no-usage-statistics --no-performance-crux` (Nutzungsdaten gehen sonst an Google), vorher im Repo von chrome-devtools-mcp `docs/configuration.md` lesen, ob `--isolated` wirklich ohne deine Anmeldungen läuft, und gegen Claude in Chrome und Playwright abgrenzen (https://github.com/ChromeDevTools/chrome-devtools-mcp)

## Womit es weitergeht

Alle Restpunkte der letzten Übergabe sind erledigt (Lizenz, Entscheidungen, wackelige Tests, Abhängigkeiten, Wächter für PR #95), die
Live-Abnahmen von Formel 1 und NFL ebenso.

1. **Zuerst fragen, was als Nächstes ansteht.** Es gibt keine geplante nächste Phase. Vorschläge:
   - **Stack-Pakete einschalten** (aus dem Ecosystem, Block unten): eigener kleiner PR.
   - **Neue Phase 4 aus „Später“** in der Projektvision wählen, z. B. weitere Wettbewerbe (DFB-Pokal, FA Cup), „als gelesen markieren“
     bei den KI-News, Push-Benachrichtigungen, Offline-Daten, Einstellungsseite. Dann mit `/grill-with-docs` klären.
   - **Schritte wieder aufnehmen**, falls eine eigene Domain in Frage kommt (eigenes ADR, Ausnahme von „Erst gratis“). Das Google-Cloud-
     Projekt `tages-dashboard` liegt im Testmodus bereit.
   - **Software-Factory-Pilot** (aus dem Ecosystem, ADR 0027 dort): Plan `~/claude-ecosystem/docs/plaene/2026-11-23-software-factory.md`.
     Koordinator ist eine Session in diesem Ordner, höchstens 2 Orca-Worker, Merge nur durch dich. Seit 2026-12-08 der erste
     Bauabschnitt des Orchestrators (ADR 0036 im Ecosystem): Mit Aufgabe 1 beginnen (Label `factory`, Issue-Vorlage, drei Pilot-Issues).
   - Grenzen und Nutzungsbedingungen von Jolpica nachlesen (Annahme 4/s, 500/Std.), z. B. mit dem Agent `quellen-leser`.
2. Am Start einer neuen Phase `docs/Tools für später.md` prüfen (lokale Supabase über Docker ist an die Schritte gebunden).

Parkplätze mit Termin:

- **NFL-Playoffs** (Projektvision, Offene Fragen): Anfang Januar 2027 aufgreifen, vor dem Ende der Regular Season.
- **K.-o.-Phase der Champions League** (Projektvision, Offene Fragen): aufgreifen, wenn die Ligaphase endet (27. Januar 2027).

Bekannte offene Punkte, ohne Eile:

- Beobachten, ob die KI-News-Kachel mit 14 Absendern unter 8 Sekunden bleibt.
- Hausfarben und Zonenfarben sind nicht mit den offiziellen Farben abgeglichen.
- Fund 6 aus dem Review von PR #81 (Tag je Partie beim Sortieren nur einmal berechnen) bewusst nicht behoben.
- Fehlversuche bei Spielberichten begrenzen: geparkt (Journal vom 2026-11-27).
- Wird ein Test wieder zufällig rot: vor dem nächsten Lauf Testname und Fehlermeldung aus `checks.sh` sichern (Journal vom 2026-11-19,
  Nachtrag).

### Aus dem Ecosystem (2026-12-02): Stack-Pakete und `checks.sh`

Eigener kleiner PR, gern vor dem nächsten Schritt der Phase ([[0032-stack-pakete-als-lokaler-marktplatz|ADR 0032]], Plan [[docs/plaene/2026-12-02-stack-pakete|Stack-Pakete]]).

- [ ] In `.claude/settings.json` die Pakete einschalten (Block `enabledPlugins` anlegen oder ergänzen):

  ```json
  "enabledPlugins": {
    "web-ts@ecosystem-stacks": true,
      "supabase@ecosystem-stacks": true
  }
  ```
- [ ] Hinweis `supabase`: Die SQL-Dateien liegen in `supabase/*.sql`, nicht in `supabase/migrations/`. Den Agent `supabase:rls-pruefer` deshalb mit Dateinamen aufrufen.
- [ ] Prüfen: neue Session im Projekt starten, eine `.ts`-Datei ändern lassen, die Statusmeldung „Prettier und ESLint prüfen die Datei …“ erscheint.

## Passende Skills

- `grill-with-docs`: eine neue Phase klären, bevor ein Plan entsteht
- `plan-schreiben`: Plan der neuen Phase nach Mock und Befragung
