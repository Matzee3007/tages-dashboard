---
titel: Lernjournal 2026-12-28 - Dependabot und NFL-Playoffs
status: aktiv
erstellt: 2026-12-28
tags: [lernjournal, dependabot, npm, rss, espn, nfl, tdd, plan-pruefer, stack-pakete, chrome-devtools-mcp]
---

# Lernjournal 2026-12-28: Dependabot und NFL-Playoffs

Fortsetzung von
[[projects/tages-dashboard/docs/journal/Lernjournal 2026-12-03 - Google Health und Restpunkte|Lernjournal 2026-12-03 - Google Health und Restpunkte]].
Gehört zu [[projects/tages-dashboard/docs/Projektvision|Projektvision]]. Session vom 2026-12-27 bis 2026-12-28, ohne aktive Phase: erst die offenen
PRs, dann die Restpunkte der Übergabe, zuletzt die Playoffs der NFL.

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
| Prüfen | Review von #137 auf `low` statt `medium` | der PR schaltet den Hook nur ein, sein Code bleibt gleich | ungefragt |
| Design | Akzentfarbe von TLDR AI ist `#C4D45A` (Gelbgrün) | war unter den Absendern noch frei | ungefragt |
| Design | Kurzzeile ohne feste Teams nennt Runde und Tage, der Knopf heißt „Ganze Runde“ | ADR 0015 will je Wettbewerb eine Zeile | ungefragt |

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

## Neu gelernt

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

## Aus dem Chat

-

## Offene Fragen

- Eigene Domain für die Schritte: weiter offen (Journal vom 2026-12-03).

## Nächste Schritte

1. In der neuen Session prüfen, ob der Hook von `web-ts` nach einer Änderung an einer `.ts`-Datei läuft.
2. NFL live abnehmen (Woche 18, Wild Card).
3. Fragen, was als neue Phase ansteht (Kandidaten unter „Später“ in der Projektvision).
