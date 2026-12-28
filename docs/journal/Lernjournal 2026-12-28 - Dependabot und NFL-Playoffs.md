---
titel: Lernjournal 2026-12-28 - Dependabot und NFL-Playoffs
status: aktiv
erstellt: 2026-12-28
tags: [lernjournal, dependabot, npm, rss, espn, nfl, tdd, plan-pruefer, stack-pakete, chrome-devtools-mcp, supabase, rls, react]
---

# Lernjournal 2026-12-28: Dependabot und NFL-Playoffs

Fortsetzung von
[[projects/tages-dashboard/docs/journal/Lernjournal 2026-12-03 - Google Health und Restpunkte|Lernjournal 2026-12-03 - Google Health und Restpunkte]].
Gehört zu [[projects/tages-dashboard/docs/Projektvision|Projektvision]]. Session vom 2026-12-27 bis 2026-12-28, ohne aktive Phase: erst die offenen
PRs, dann die Restpunkte der Übergabe, zuletzt die Playoffs der NFL.

Zweite Session am 2026-12-28: Phase 4 „KI-News als gelesen markieren“ vom Mock bis zur Abnahme.

## Erledigt

- [x] Dependabot-PRs #123, #128, #130, #132, #133 und #134 gemergt, #127 als überholt geschlossen. #131 hat Dependabot selbst durch #134 ersetzt.
  Danach keine offenen Sicherheitsmeldungen mehr. Next.js steht auf 16.5.3.
- [x] Login mit den Updates von Supabase (#134) und Next.js (#128) in den Vorschauen von Vercel getestet (Entwickler).
- [x] TLDR AI als 15. Absender der KI-News (PR #135).
- [x] Claude Updates liest den offiziellen Feed `claude.com/changelog/rss.xml`, der alte Leser ist entfernt (PR #136,
  [[projects/tages-dashboard/docs/adr/0007-seiten-mit-node-html-parser|ADR 0007]], Nachtrag 2026-12-28).
- [x] Stack-Pakete `web-ts` und `supabase` eingeschaltet (PR #137).
- [x] `chrome-devtools-mcp` geprüft und in [[projects/tages-dashboard/docs/Tools für später|Tools für später]] vorgemerkt (PR #138).
- [x] NFL-Playoffs gebaut: Runden, offene Teams, offene Uhrzeiten (PR #139,
  [[projects/tages-dashboard/docs/plaene/2026-12-28-nfl-playoffs|Plan]], 519 Tests grün).
- [x] Phase 4 gebaut, gemergt und abgenommen: KI-News als gelesen markieren (PR #141,
  [[projects/tages-dashboard/docs/plaene/2026-12-28-ki-news-gelesen|Plan]],
  [[projects/tages-dashboard/docs/adr/0017-gelesen-in-supabase|ADR 0017]], 560 Tests grün). Abnahme durch den Entwickler im Browser am Mac,
  auf dem iPhone und in der Mac-App.
- [x] Tabelle `gelesen` in Supabase angelegt, Zugriff als Besitzer, fremdes Konto und `anon` geprüft.
- [ ] Abnahme der NFL live: Woche 18 ab dem 6. Januar, Wild Card ab dem 13. Januar 2027.

## Entscheidungen

| Art | Entscheidung | Warum | Wer |
|---|---|---|---|
| Produkt | heise bleibt draußen, auch der KI-Themen-Feed | nur 28 der 45 neuesten Titel mit KI-Bezug, dazu Werbung und Bezahlartikel | Entwickler |
| Produkt | TLDR AI kommt dazu, Ben's Bites und GitHub Trending nicht | eine Ausgabe pro Werktag, nur KI; Trending hat kein Datum | Entwickler |
| Produkt | Claude Updates zeigt einzelne Einträge statt einer Zeile pro Tag | ADR 0007, Nachtrag 2026-12-28 | Entwickler |
| Produkt | In den Playoffs bleiben die Tabellen stehen, kein Turnierbaum | kleinste Änderung, sicher vor dem 13. Januar fertig | Entwickler |
| Produkt | Partien mit offenen Teams ersetzt ein Satz, eine fehlende Uhrzeit heißt „offen“ | keine falschen Uhrzeiten, keine leeren Zeilen | Entwickler |
| Technik | `chrome-devtools-mcp` vorerst nicht einrichten | fast alles liegt hinter dem Login, `--isolated` startet ohne Anmeldungen | Entwickler |
| Prüfen | #135 und #136 ohne `/code-review` | nur Feed-Adressen und gelöschter Code | Entwickler |
| Prüfen | Review von #137 auf `low` statt `medium` | der PR schaltet den Hook nur ein, sein Code bleibt gleich | Entwickler |
| Design | Akzentfarbe von TLDR AI ist `#C4D45A` (Gelbgrün) | war unter den Absendern noch frei | Entwickler |
| Design | Kurzzeile ohne feste Teams nennt Runde und Tage, der Knopf heißt „Ganze Runde“ | ADR 0015 will je Wettbewerb eine Zeile | Entwickler |

| Produkt | Phase 4 ist „KI-News als gelesen markieren“ | überschaubar und bei jedem Öffnen der News nützlich | Entwickler |
| Produkt | Öffnen, Aufklappen und ein Kreis markieren, Gelesenes bleibt blasser stehen | ADR 0017 | Entwickler |
| Design | Mock Variante A: Kreis rechts neben dem Titel, kein Textknopf | die Karten bleiben ruhig und werden nicht höher | Entwickler |
| Technik | Gelesenes liegt in Supabase, nicht im Browser | ADR 0017 | Entwickler |
| Technik | Lokale Supabase über Docker weiter zurückgestellt | für drei kleine Tabellen reicht je eine SQL-Datei | Entwickler |
| Technik | Je Meldung läuft nur eine Speicherung, danach gilt die nächste Abfrage | ADR 0017, Funde 1 bis 4 aus dem Review | Entwickler |
| Prüfen | Alle sechs Funde aus dem Review von #141 behoben | die Anzeige passte sonst gelegentlich nicht zum gespeicherten Stand | Entwickler |

## Befehle: Dependabot-PRs prüfen und mergen

```bash
gh pr list --state open --json number,title,mergeable,files,statusCheckRollup
gh pr merge 130 --merge --match-head-commit <sha>
gh pr comment 131 --body '@dependabot rebase'
gh api 'repos/{owner}/{repo}/dependabot/alerts?state=open'
```

- `gh pr list … --json`: zeigt je PR Dateien, Konflikte und Ergebnis der CI auf einen Blick.
- `--match-head-commit`: mergt nur, wenn der PR noch genau auf dem geprüften Commit steht.
- `@dependabot rebase`: Dependabot setzt seinen PR neu auf den aktuellen `main`. Nötig, wenn ein anderer PR dieselben Zeilen geändert hat.
- `gh api …/alerts`: offene Sicherheitsmeldungen.

## Befehle: Playoffs bei ESPN ansehen

```bash
/usr/bin/curl -s --compressed 'https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard?week=1&seasontype=3'
```

- `seasontype=3` sind die Playoffs, `week` ist die Runde. Mehr in [[projects/tages-dashboard/docs/tools/ESPN|ESPN]].

## Befehle: Tabelle anlegen und als Fremder prüfen

```bash
supabase db query --linked --project-ref imebsydcnchziitgccxs -f supabase/gelesen.sql
```

- Führt die SQL-Datei in der echten Datenbank aus. Mit demselben Befehl lief eine Probe, die mit `set local role` in die Rollen
  `authenticated` und `anon` wechselt. So lassen sich Zugriffsregeln ohne Schlüssel und ohne Anmeldung prüfen.

## Neu gelernt

### Grant und RLS

Ein Grant legt fest, ob eine Rolle eine Tabelle überhaupt benutzen darf. RLS (Row Level Security) legt danach fest, welche Zeilen sie sieht.
Beides muss passen. Fehlt der Grant, meldet Postgres `42501`, auch für den Besitzer.

### Race Condition (Wettlauf)

Zwei Anfragen sind gleichzeitig unterwegs, und die ältere kommt zuletzt an. Dann gewinnt der falsche Stand. Dagegen hilft eine Warteschlange:
je Meldung nur eine Speicherung auf einmal, danach der letzte Wunsch.

### Sofort anzeigen, dann speichern

Ein Klick wirkt gleich, das Speichern läuft im Hintergrund. Dafür muss die Seite wissen, wohin sie nach einem Fehler zurückgeht und ab wann
wieder der Server gilt. Genau dort lagen vier der sechs Funde aus dem Review.

### „Nicht lesbar“ ist nicht „leer“

Bei einem Ausfall lieferte der Server die Meldungen ohne „gelesen“, und alles wäre wieder „Neu“ geworden. Jetzt sagt ein eigenes Feld
(`gelesenUnbekannt`), dass der Stand fehlt, und die offene Seite behält den letzten bekannten.

### Platzhalter, die wie Daten aussehen

ESPN liefert für Partien ohne feste Uhrzeit trotzdem eine Zeit (05:00 UTC) und für offene Teams eine id (`-1`, `-2`). Nur `timeValid: false`
und die negative id verraten, dass es Platzhalter sind. Ohne Prüfung stünde „06:00“ in der Kachel und ab dann „läuft“.

### Feed vor Auslesen

Viele Seiten nennen ihren Feed im HTML mit `application/rss+xml`. Danach zu suchen lohnt sich, bevor man einen Leser für eine umgebaute Seite
anpasst.

### Gegenprobe

Nach dem ersten Grün eine Zeile absichtlich kaputt machen: Der Test muss rot werden. So fiel auf, dass kein Test ein einzelnes offenes Heimteam
abdeckte.

### Prüfung gegen Entscheidungen

Code-Review und Tests waren grün, trotzdem fehlte in der Liste im Reiter Sport die Zeile der NFL. Gefunden hat das der `plan-pruefer`, weil er den
Branch auch mit den ADRs vergleicht.

## Fehler und Lösungen

### `Kanal https://support.claude.com/… ließ sich nicht laden: Error: Keine Meldung auf der Seite gefunden`

- **Wo:** beim Live-Test der Feeds für TLDR AI. Claude Updates zeigte still nur noch den Feed der Entwickler-Plattform.
- **Ursache:** Anthropic hat die Versionshinweise nach `claude.com/changelog` verschoben und neu aufgebaut. Das Update von `node-html-parser` war es
  nicht: 9.0.7 und 9.0.23 scheitern an der Seite gleich.
- **Lösung:** offizieller Feed der neuen Seite (PR #136).
- **Prüfen:** In der Kachel stehen bei Claude Updates einzelne Einträge mit Links auf `claude.com/changelog/…`.

### `CONFLICT (content): Merge conflict in package.json`

- **Wo:** beim Zusammenführen von #128 mit `main` in einer Wegwerfkopie, kurz nach dem Merge von #134.
- **Ursache:** Beide PRs ändern benachbarte Zeilen. GitHub zeigte direkt nach dem Merge noch den alten Stand `MERGEABLE CLEAN`.
- **Lösung:** `@dependabot rebase`, danach den neuen Stand mit dem geprüften vergleichen und erst nach grüner CI mergen.
- **Prüfen:** `gh pr view 128 --json mergeable`, einige Sekunden nach dem anderen Merge.

### `Gesperrt durch hooks/geheimnis_schutz.py: .env.local enthält Geheimnisse und wird nicht gelesen oder geändert`

- **Wo:** bei der Prüfung der Tabelle `gelesen` als Fremder über die REST-Schnittstelle, dafür wäre der Publishable Key nötig gewesen.
- **Ursache:** Der Hook sperrt den ganzen Befehl, sobald der Dateiname darin vorkommt, auch als reiner Text.
- **Lösung:** ohne Schlüssel in der Datenbank geprüft, mit der Rolle `anon` und einem fremden Konto.
- **Prüfen:** Die Probe endet mit Exit-Code 0, die Tabelle ist danach leer.

### `TypeError: Cannot read properties of null (reading 'markiere')`

- **Wo:** in den ersten Tests von `useGelesen`.
- **Ursache:** `act` bekam das Versprechen des Speicherns zurück und wartete darauf. Der Test beantwortet es aber erst später.
- **Lösung:** in `act` nur aufrufen, nichts zurückgeben.
- **Prüfen:** `npx vitest run use-gelesen`

## Aus dem Chat

-

## Offene Fragen

- Eigene Domain für die Schritte: weiter offen (Journal vom 2026-12-03).

## Nächste Schritte

1. In der neuen Session prüfen, ob der Hook von `web-ts` nach einer Änderung an einer `.ts`-Datei läuft.
2. NFL live abnehmen (Woche 18, Wild Card).
3. Fragen, was nach Phase 4 ansteht (Kandidaten unter „Später“ in der Projektvision).
