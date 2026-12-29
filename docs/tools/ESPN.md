---
titel: ESPN
status: aktiv
erstellt: 2026-11-09
tags: [tools, api, sport, bundesliga, espn]
---

# ESPN

Gehört zu [[projects/tages-dashboard/docs/tools/Tools Übersicht|Tools Übersicht]]. Plan:
[[projects/tages-dashboard/docs/plaene/2026-11-08-bundesliga|Plan: Bundesliga-Kachel]], Entscheidung:
[[projects/tages-dashboard/docs/adr/0009-bundesliga-von-espn|ADR 0009]].

## Was ist das?

Die Schnittstelle hinter den Seiten von ESPN, einem US-Sportsender. Sie liefert Spielstände, Torschützen, Logos und Tabellen als JSON, ohne
Schlüssel. **Inoffiziell:** ESPN dokumentiert sie nicht, sie kann sich ohne Ankündigung ändern.

## Wofür nutzen wir es?

Für die Fußball-Kacheln (`lib/kacheln/fussball/`): Spieltag live, Torschützen und Logos, bei der Bundesliga auch die Tabelle. Gewählt
am 2026-11-08, weil OpenLigaDB Ergebnisse oft erst Stunden später hat. Seit 2026-11-16 auch für die Premier League (`eng.1`), deren
Tabelle von [[projects/tages-dashboard/docs/tools/football-data.org|football-data.org]] kommt (ADR 0011). Seit 2026-11-16 auch für die
Partien der Champions League (`uefa.champions`), Tage, Nummer und Tabelle von football-data.org. Später die NFL (Phase 3, Schritt 4).

## Wichtige Begriffe

- **Liga-Kürzel:** `ger.1` ist die Bundesliga, `eng.1` die Premier League, `uefa.champions` die Champions League.
- **`state`:** Zustand einer Partie: `pre` (noch nicht angepfiffen), `in` (läuft), `post` (vorbei). Den Anpfiff meldet ESPN manchmal
  verspätet, deshalb zählt `pre` nach dem Anstoß bei uns schon als laufend. Verlegte oder abgesagte Partien erkennt die Kachel am
  Statusnamen (`status.type.name`): `STATUS_POSTPONED`, `STATUS_CANCELED`.
- **Team-id:** feste Nummer eines Teams, z. B. `132` für den FC Bayern. Damit erkennen wir Mein Team und die deutschen Kurznamen
  (`TEAMS_BUNDESLIGA`, `TEAMS_PREMIER_LEAGUE` und `TEAMS_CHAMPIONS_LEAGUE` in `lib/einstellungen.ts`). Ein Team hat in allen
  Wettbewerben dieselbe id (Arsenal `359`, Dortmund `124`).
- **Kalender der Champions League:** `leagues[0].calendar` enthält dort keine Tage, sondern ein Objekt mit Phasen (`entries`:
  „League Phase“ 2026-08-27 bis 2027-02-15, dann K.-o.-Runden). Die Tage kommen deshalb aus dem Spielplan von football-data.org
  (ADR 0011, Nachtrag 2026-11-16).

## Abrufe

| Abruf | Adresse | Speicher |
|---|---|---|
| Kalender (alle Tage mit Spielen) | `https://site.api.espn.com/apis/site/v2/sports/soccer/ger.1/scoreboard`, Feld `leagues[0].calendar` | 24 Std. |
| Partien eines Tages | `…/ger.1/scoreboard?dates=20261108` | 15 Min., bei laufender Partie frisch (`cache: "no-store"`) |
| Tabelle (nur Bundesliga) | `https://site.api.espn.com/apis/v2/sports/soccer/ger.1/standings` | 15 Min., bei laufender Partie frisch (`cache: "no-store"`) |
| Liveticker einer Partie (Spielberichte, ADR 0013) | `…/ger.1/summary?event=<id>`, Feld `keyEvents` (`clock.displayValue`, `type.text`, `text`, englisch), ohne `Substitution`. `commentary` (ganzer Liveticker, rund 8.700 Zeichen) war für das Modell zu viel | ohne, holt nur der Container auf dem Mac |

Für die Premier League dieselben Adressen mit `eng.1`. Die Champions League (`uefa.champions`) ruft keinen Kalender und keine Tabelle ab,
nur die Partien eines Tages. Fehlt der Spielplan von football-data.org oder ist er leer, holt sie `…/uefa.champions/scoreboard` ohne Datum
(15 Min.) und nimmt dessen Tage. Das ist nur ein Tag (der aktuelle oder nächste mit Spielen), bei zwei Abenden also nur einer davon. Alle mit `User-Agent: Tages-Dashboard`, 5 Sekunden Zeitlimit und der id der
Kachel als Etikett für den Knopf ↻ (`bundesliga`, `premier-league`, `champions-league`, ADR 0008). Eine gespeicherte
Antwort darf höchstens doppelt so alt sein wie ihre Speicherzeit, mindestens 1 Stunde, sonst gilt sie als Ausfall (wie ADR 0005).

**NFL** (Plan NFL, Etikett `nfl`): Kalender `…/football/nfl/scoreboard` (Feld `leagues[0].calendar`, Eintrag `Regular Season` mit Woche,
`startDate`, `endDate`; 24 Std.), eine Woche `…/nfl/scoreboard?week=12&seasontype=2` (15 Min., live frisch; spielfreie Teams in
`week.teamsOnBye`), Tabelle `https://site.api.espn.com/apis/v2/sports/football/nfl/standings?level=3` (Conferences mit je vier Divisions,
Felder `wins`, `losses`, `ties`, `playoffSeed`; 15 Min., live frisch), Scoring-Plays `…/nfl/summary?event=<id>` (Feld `scoringPlays` mit
`period.number`, `clock.displayValue`, `type.abbreviation`, `text`, `team.id`; nur laufende Partien und Mein Team, beendet 24 Std.). Der
Kalender wechselt die Woche schon am Mittwoch 08:00 UTC, die Kachel hält die alte Woche nach der Regel aller Wettbewerbe bis Mitternacht.

**NFL-Playoffs** (Plan NFL-Playoffs, geprüft am 2026-12-28): dieselbe Adresse mit `seasontype=3`, `week` ist die Runde (2026/27: 1 Wild Card,
2 Divisional Round, 3 Conference Championships, 4 Super Bowl). Die Runden stehen im Kalender unter `Postseason`, der Name in `label`. In der
Vorsaison war Runde 4 der Pro Bowl und der Super Bowl Runde 5, deshalb kommen Nummer und Name immer aus dem Kalender. Platzhalter:

- **Team steht nicht fest:** `team.id` ist `-1` (Heim) oder `-2` (Gast), Name `TBD`. Die Kachel zählt solche Partien nur.
- **Uhrzeit steht nicht fest:** `competitions[0].timeValid` ist `false`, `date` trägt den richtigen Tag mit 05:00 UTC. Gilt auch in der Regular
  Season: Am 2026-12-28 traf das alle 16 Partien der Woche 18. Die Kachel zeigt dann „offen“ (`zeitOffen`).

**Pokale** ([[projects/tages-dashboard/docs/adr/0018-pokale-als-eigene-kachel-art|ADR 0018]], geprüft am 2026-12-29): `ger.dfb_pokal` und `eng.fa`, dieselbe Adresse `…/scoreboard`.

- **Ganzes Jahr oder ganzer Monat:** `?dates=2027&limit=400` und `?dates=202702` geben alle Partien des Zeitraums (Status 200). Ein
  Kalenderjahr enthält zwei Saisons, `season.year` ist das Jahr, in dem die Saison beginnt.
- **Runde:** `season.slug` je Partie (`third-round`, `round-of-16`, `quarterfinals` …). Im FA Cup heißt das Achtelfinale `fifth-round`.
- **Kalender:** `leagues[0].calendar` nennt nur Zeiträume der Runden, keine Tage. Der Abruf ohne Datum ist unzuverlässig: Am 2026-12-29 gab er
  im DFB-Pokal den 2. Dezember zurück, nicht das Viertelfinale im Februar.
- **Verlängerung und Elfmeterschießen:** `STATUS_FINAL_AET`, `STATUS_FINAL_PEN` mit `shootoutScore` je Team, `winner` je Team.

**Logos für dunklen Grund:** `…/teamlogos/soccer/500-dark/<id>.png` statt `…/500/<id>.png`. Einzelne Teams haben keines (404, z. B. Barnet
`280`), dann lädt die Kachel das normale.

Zum Ausprobieren im Terminal:

```bash
/usr/bin/curl -s --compressed 'https://site.api.espn.com/apis/site/v2/sports/soccer/ger.1/scoreboard?dates=20261108' | head -c 500
```

## Fehler

- **`{"code":400,"message":"Failed to get events endpoint."}`:** Ursache: ein Datumsbereich wie `dates=20261106-20261108`. Bei Fußball geht
  nur ein einzelner Tag. Lösung: ein Abruf pro Tag des Spieltags.
- **`'utf-8' codec can't decode byte 0x8b`** beim Lesen mit Python: Ursache: ESPN schickt die Antwort mit gzip gepackt. Lösung: `curl`
  mit `--compressed`.

- **Elfmeter aus dem Elfmeterschießen stehen als Tore in `details[]`:** Ursache: ESPN setzt dort `scoringPlay: true`. Lösung: Einträge mit
  `shootout: true` auslassen (`leseTag`).

## Stand

- 2026-11-08: Vom Mac aus Status 200. Am 2026-10-24 kam bei der NFL noch 403.
- 2026-11-09: Vom Server bei Vercel aus Status 200 in rund 60–70 ms (Versuch im Plan).
- 2026-11-16: `uefa.champions` vom Mac aus Status 200, ein Tag (`?dates=20261124`) mit 9 Partien, Zeiträume wieder 400.
- 2026-11-17: Jedes Tor in `competitions[0].details[]` trägt `team.id`, das Team, dem es gutgeschrieben wird. Bei einem Eigentor
  (`ownGoal: true`) ist das der Gegner des Schützen, geprüft an 5 Eigentoren der Bundesliga und Premier League (z. B. Bischof → Freiburg).
  Daraus liest `leseTag` die Seite des Tors (`heim` oder `gast`).
- 2026-11-24: NFL vom Mac und vom Server bei Vercel aus Status 200 (`scoreboard` 15 KB, `standings` 8 KB, mit `?level=3` je Division).
  Der frühere 403 vom 2026-10-24 tritt nicht mehr auf.
