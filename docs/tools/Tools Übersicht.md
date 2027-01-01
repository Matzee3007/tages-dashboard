---
titel: Tools Übersicht
status: aktiv
erstellt: 2026-10-24
tags: [tools, übersicht, lernen]
---

# Tools Übersicht

Landkarte aller Werkzeuge im Projekt. Gehört zu [[projects/tages-dashboard/docs/Projektvision|Projektvision]]. Abkürzungen stehen in [[Abkürzungen]].

Werkzeuge, die jedes Projekt nutzt (Terminal, Git, Claude Code, Docker …), haben ihre Notiz im Ecosystem
([[Werkzeuge Übersicht]]). Hier steht für sie nur, wie sie in diesem Projekt eingerichtet sind
(`<Werkzeug> - Einrichtung.md`). Werkzeuge nur dieses Projekts haben ihre ganze Notiz hier, im Aufbau:
Was ist das, wofür nutzen wir es, wichtige Begriffe, wie wir es eingerichtet haben, typischer Ablauf,
alle benutzten Befehle, Fehler.

## Im Einsatz

| Werkzeug | Seit | Wofür in einem Satz |
|---|---|---|
| [[Git]], [[GitHub und gh]] | 2026-10-24 | Versionen und Repo `tages-dashboard` |
| [[Claude Code]] | 2026-10-24 | KI-Entwickler im Terminal |
| [[projects/tages-dashboard/docs/tools/Next.js.md\|Next.js]] | 2026-10-24 | App, Seiten und Server-Code |
| [[projects/tages-dashboard/docs/tools/Vitest, ESLint und Prettier\|Vitest, ESLint und Prettier]] | 2026-10-24 | Tests, Linter, Formatierung |
| [[GitHub Actions]] ([[projects/tages-dashboard/docs/tools/GitHub Actions - Einrichtung\|Einrichtung]]) | 2026-10-25 | prüft jeden PR mit `npm run check` und Build |
| [[projects/tages-dashboard/docs/tools/Dependabot - Einrichtung\|Dependabot]] | 2026-11-03 | schlägt per PR neue Versionen von Paketen und Actions vor |
| [[projects/tages-dashboard/docs/tools/Vercel\|Vercel]] | 2026-10-26 | bringt die App ins Netz, Vorschau je PR |
| [[projects/tages-dashboard/docs/tools/Supabase\|Supabase]] | 2026-11-01 | Login für genau einen Nutzer, später Datenbank |
| [[projects/tages-dashboard/docs/tools/Tauri\|Tauri]] | 2026-11-03 | zeigt das Dashboard als eigene Mac-App mit Symbol in der Menüleiste |
| [[projects/tages-dashboard/docs/tools/fast-xml-parser\|fast-xml-parser]] | 2026-11-04 | wandelt RSS- und Atom-Feeds in Daten um |
| [[projects/tages-dashboard/docs/tools/node-html-parser\|node-html-parser]] | 2026-11-07 | liest Titel, Links und Daten aus Seiten ohne Feed |
| [[projects/tages-dashboard/docs/tools/ESPN\|ESPN]] | 2026-11-09 | liefert Bundesliga, Premier League, Champions League, DFB-Pokal, FA Cup und NFL live: Partien, Torschützen, Logos, Tabelle (inoffiziell) |
| [[projects/tages-dashboard/docs/tools/OpenLigaDB\|OpenLigaDB]] | 2026-11-09 | liefert den Spielplan für die Nummer des Spieltags |
| [[projects/tages-dashboard/docs/tools/Docker Model Runner\|Docker Model Runner]] (zu [[docs/werkzeuge/Docker\|Docker]]) | 2026-11-15 | Container mit lokalem Sprachmodell fasst die KI-News zusammen |
| [[projects/tages-dashboard/docs/tools/football-data.org\|football-data.org]] | 2026-11-16 | liefert Spieltag und Tabelle von Premier League und Champions League |
| [[projects/tages-dashboard/docs/tools/Jolpica\|Jolpica]] | 2026-11-27 | liefert Kalender, Ergebnisse und WM-Wertung der Formel 1 |
| [[projects/tages-dashboard/docs/tools/GitHub Issues - Einrichtung\|GitHub Issues]] | 2027-01-01 | Warteschlange der Software-Factory, das Label `factory` ist die Freigabe |
