---
titel: Tools für später
status: aktiv
erstellt: 2026-10-24
tags: [tools, später]
---

# Tools für später

Werkzeuge, die für dieses Projekt interessant sind, aber jetzt noch nicht passen. Gehört zu [[projects/tages-dashboard/docs/Projektvision|Projektvision]].
Beim Start jeder Phase prüfen (Regel der globalen `CLAUDE.md`). Werkzeuge für alle Projekte stehen in den
[[docs/Tools für später|Tools für später des Ecosystems]].

Aufbau je Eintrag:

```markdown
## <Werkzeug>

- **Link:** <URL>, <Lizenz>
- **Was:** <ein bis zwei Sätze>
- **Warum noch nicht:** <Grund>
- **Wann prüfen:** <Phase oder Anlass>
```

## Docker (für die lokale Supabase)

- **Link:** https://supabase.com/docs/guides/local-development, Supabase-CLI unter MIT, Docker Desktop privat kostenlos (Lizenzen nicht
  nachgeprüft). Allgemeine Notiz: [[docs/werkzeuge/Docker|Docker]]. Auf dem Rechner ist Docker schon installiert.
- **Was:** Die Supabase-CLI startet über Docker eine lokale Kopie von Supabase. Damit lassen sich Migrationen und Zugriffsregeln testen,
  ohne die echte Datenbank anzufassen. Ein eigenes Dockerfile braucht es dafür nicht.
- **Warum noch nicht:** Für die drei kleinen Tabellen (`zusammenfassungen`, `spielberichte`, `gelesen`) reicht eine SQL-Datei je
  Tabelle, geprüft am Start von Phase 4 (2026-12-28). Vercel betreibt die App ohne Container, die Mac-App wird direkt auf
  macOS gebaut, und `npm ci` hält die Umgebung gleich (entschieden am 2026-11-04).
- **Wann prüfen:** sobald die Schritte eigene Tabellen brauchen (seit 2026-12-03 nach „Später“ verschoben, ADR 0016). Der Fahrplan sieht eine lokale Supabase ohnehin
  nicht vor Phase 4 vor.

## chrome-devtools-mcp

- **Link:** https://github.com/ChromeDevTools/chrome-devtools-mcp, BSD-3-Clause (npm, Version 1.17.0). Allgemeine Notiz:
  [[chrome-devtools-mcp]], Vorlage für `.mcp.json`:
  [[projects/musik-app/docs/tools/chrome-devtools-mcp - Einrichtung|chrome-devtools-mcp - Einrichtung (musik-app)]].
- **Was:** MCP-Server von Google. Er startet ein eigenes Chrome und misst Ladezeiten (Performance-Trace), prüft mit Lighthouse z. B. die
  Barrierefreiheit und untersucht den Speicher.
- **Warum noch nicht:** Fast alle Seiten liegen hinter dem Login. Mit `--isolated` startet Chrome laut Doku mit einem leeren Profil, der
  Entwickler müsste sich in jeder Sitzung neu anmelden. Konsole und Netzwerk liest auch Claude in Chrome (geprüft am 2026-12-28).
- **Wann prüfen:** wenn Ladezeit oder Barrierefreiheit gezielt besser werden soll. Dann mit fester Version, `--isolated`,
  `--no-usage-statistics` und `--no-performance-crux`, sonst gehen Nutzungsdaten und Adressen an Google.
