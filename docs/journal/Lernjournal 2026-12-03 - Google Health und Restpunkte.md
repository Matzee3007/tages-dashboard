---
titel: Lernjournal 2026-12-03 - Google Health und Restpunkte
status: aktiv
erstellt: 2026-12-03
tags: [lernjournal, google-health-api, oauth, dependabot, npm, vitest, code-review, fehler-diagnose]
---

# Lernjournal 2026-12-03: Google Health und Restpunkte

Fortsetzung von [[projects/tages-dashboard/docs/journal/Lernjournal Phase 4 - Aussehen H3|Lernjournal Phase 4 - Aussehen H3]].
Gehört zu [[projects/tages-dashboard/docs/Projektvision|Projektvision]]. Session vom 2026-12-01 bis 2026-12-03. Geplant war der Start von
Phase 4 – Schritte, daraus wurde eine Klärung der Datenquelle und das Abarbeiten der Restpunkte. Eine aktive Phase gibt es danach nicht.

## Erledigt

- [x] Datenquelle der Schritte geklärt: Fitbit/Pixel Watch statt Apple Health, Doku der Google Health API mit `quellen-leser`
  ausgewertet, [[projects/tages-dashboard/docs/adr/0016-schritte-ueber-google-health-api|ADR 0016]] (PR #108).
- [x] Google-Cloud-Projekt `tages-dashboard` angelegt, Google Health API aktiviert, Zustimmungsbildschirm im Testmodus. Der Wechsel auf
  „In Production“ scheitert an der Domain.
- [x] Schritte in der Roadmap nach „Später“ verschoben, Nachtrag in ADR 0016 (PR #113).
- [x] Dependabot-PRs #109, #110, #111 nach `checks.sh` und `/code-review low` gemergt, ein Fund bei #111 als Fehlalarm nachgewiesen.
- [x] Alte Branches lokal (5) und auf GitHub (3) gelöscht, alle waren in `main` enthalten.
- [x] MIT-Lizenz mit Abschnitt in der README (PR #114).
- [x] 5 ungefragte Entscheidungen vom 2026-11-30 bestätigt (PR #115).
- [x] Wackelige Tests: mit `fehler-diagnose` nicht nachstellbar, Punkt geschlossen (PR #116).
- [x] `jsdom` und `tsx` nach `dependencies`, weil der Container `zusammenfassen` sie zur Laufzeit braucht (PR #117).
- [x] Drei schlafende Funde aus dem Review von PR #95 mit Wächter-Tests abgesichert, drei Nits aus `/code-review medium` behoben
  (PR #118, 505 Tests grün).
- [x] Dependabot-Warnungen `cross-spawn` (critical) und `minimatch` (moderate) mit `npm audit fix` geschlossen (PR #119).

## Entscheidungen

| Art | Entscheidung | Warum | Wer |
|---|---|---|---|
| Technik | Schritte über die Google Health API, der Server holt sie mit OAuth | [[projects/tages-dashboard/docs/adr/0016-schritte-ueber-google-health-api\|ADR 0016]] | Entwickler |
| Produkt | Neuanmeldung bei Google alle 7 Tage (Testmodus) kommt nicht in Frage | zu lästig | Entwickler |
| Produkt | Vorerst keine eigene Domain, Schritte nach „Später“ | ADR 0016, Nachtrag 2026-12-03 | Entwickler |
| Prüfen | Schlafende Funde aus PR #95 mit Wächter-Tests absichern statt umbauen | heute tritt keiner auf, der Test erzwingt die Entscheidung, wenn es so weit ist | Entwickler |
| Prüfen | Wackelige Tests als „nicht nachstellbar“ schließen, beim nächsten Mal Ausgabe sichern | 59 Läufe grün, ohne Signal kein Fix | Entwickler |
| Technik | Neben `jsdom` auch `tsx` nach `dependencies` | der Container startet mit `npx tsx`, gleicher Grund | Entwickler (bestätigt 2026-12-03) |
| Bauen | README sagt, dass Inhalte fremder Quellen nicht unter die MIT-Lizenz fallen | sie gehören nicht dem Entwickler | Entwickler (bestätigt 2026-12-03) |
| Prüfen | Bei PR #118 nach `low` ein zweites Review auf `medium` | `low` lässt Testdateien aus und hatte nichts geprüft | Entwickler (bestätigt 2026-12-03) |
| Betrieb | Dependabot-Warnungen sofort mit `npm audit fix` schließen | 1 Warnung critical, nur Werkzeuge zum Entwickeln betroffen | Entwickler (bestätigt 2026-12-03) |

## Befehle: Google-Doku holen und auswerten

```bash
/usr/bin/curl -sL --compressed -o "$f" -w "$p %{http_code}\n" "https://developers.google.com/$p"
python3 -I html2text.py <html-ordner> <text-ordner>
```

- `curl … -w "%{http_code}"`: lädt jede Seite in den Scratchpad und zeigt den HTTP-Status (404 = Seite gibt es nicht).
- `python3 -I html2text.py`: wandelt HTML in Text, ohne dass die Hauptsitzung die fremden Inhalte liest. Der Agent `quellen-leser`
  wertet sie danach aus (Regel „Fremde Inhalte lesen lassen“).

## Befehle: Pull Requests von Dependabot prüfen

```bash
gh pr checkout 111
npm ci && bash checks.sh
cargo metadata --format-version 1 --locked
gh pr view 110 --json mergeable
```

- `gh pr checkout <nr>`: holt den Branch des PRs lokal. Kennt kein `-q`.
- `npm ci && bash checks.sh`: installiert genau die neuen Versionen und prüft alles damit.
- `cargo metadata --locked`: bricht ab, wenn `Cargo.lock` nicht zu den Vorgaben passt. Damit war der Fund zu `syn` 3 → 2 widerlegt.
- `gh pr view --json mergeable`: `UNKNOWN` heißt nur, dass GitHub nach einem Merge noch rechnet.

## Befehle: Aufräumen

```bash
git branch --merged main
git branch -d <name>
git push origin --delete <name>
git fetch --prune
```

- `git branch --merged main`: zeigt Branches, deren Commits schon alle in `main` sind.
- `git branch -d`: löscht lokal, verweigert aber, wenn noch Ungemergtes drin ist.
- `git push origin --delete`: löscht den Branch auf GitHub.
- `git fetch --prune`: entfernt lokale Verweise auf gelöschte Branches.

## Befehle: Wackelige Tests suchen

```bash
npx vitest run --reporter=json --outputFile=<datei>
rm -rf node_modules/.vite
for j in 1 2 3 4 5 6 7 8; do npx vitest run … & done; wait
```

- `--reporter=json`: Ergebnis mit Namen und Dauer je Test, maschinenlesbar zum Zählen.
- `rm -rf node_modules/.vite`: kalter Cache wie nach einem Branchwechsel.
- `… & … wait`: mehrere Läufe gleichzeitig erzeugen Last.

## Befehle: Abhängigkeiten

```bash
npm install --save-prod jsdom@^31.0.1 tsx@^4.23.15
npm ci --omit=dev
npm audit fix
```

- `npm install --save-prod`: verschiebt Pakete nach `dependencies`, in der Sperrdatei fällt nur `"dev": true` weg.
- `npm ci --omit=dev`: installiert ohne devDependencies. Als Gegenprobe: `main` scheiterte mit `Cannot find module 'jsdom'`, der neue Stand
  lud den Code des Containers.
- `npm audit fix`: hebt betroffene Pakete im erlaubten Versionsbereich, hier nur `package-lock.json`.

## Neu gelernt

### Google Health API

Die Nachfolgerin der Fitbit Web API, die seit dem 2026-11-02 abgeschaltet ist. Der Server holt Daten mit OAuth im Namen des Nutzers. Im
Testmodus laufen Refresh-Tokens nach 7 Tagen ab, im Produktionsmodus erst nach Widerruf oder etwa 6 Monaten ohne Nutzung.

### OAuth und Refresh-Token

Mit OAuth erlaubt man einer App den Zugriff auf ein Konto, ohne ihr das Passwort zu geben. Das Zugangs-Token gilt etwa eine Stunde, mit dem
langlebigen Refresh-Token holt sich der Server selbst ein neues. Der Refresh-Token muss geheim auf dem Server liegen.

### Public Suffix List

Eine öffentliche Liste von Endungen, unter denen viele Fremde eigene Seiten haben, z. B. `vercel.app` und `github.io`. Google nimmt solche
Domains nicht als autorisierte Domain an, weil sie nicht einem allein gehören.

### Domains mietet man

Eine Domain kauft man nicht für immer, man bezahlt sie jährlich, höchstens 10 Jahre im Voraus (Regel der ICANN).

### Schlafender Fehler und Wächter-Test

Ein Fehler, der mit den heutigen Einstellungen nicht auftritt, aber bei einer neuen Kachel aufwacht. Ein Test auf die Einstellungen macht
die Annahme sichtbar und wird rot, sobald sie bricht. Eine Gegenprobe (Einstellung kurz brechen) zeigt, dass er wirklich anschlägt.

### Dependabot-Warnungen

GitHub vergleicht die Sperrdatei mit bekannten Lücken. `scope: development` heißt, das Paket steckt nur in Werkzeugen zum Entwickeln,
nicht in der ausgelieferten App. Nach dem Merge zeigt GitHub die Warnung noch eine Weile als offen, bis es neu gescannt hat. Hier waren beide wenige Minuten nach
PR #119 geschlossen (0 offene Warnungen).

### Sperrdatei und `--locked`

`Cargo.lock` und `package-lock.json` halten die genauen Versionen fest. Mit `--locked` darf Cargo sie nicht ändern und bricht ab, wenn sie
nicht passt. In Rust können mehrere Hauptversionen eines Pakets (hier `syn` 1, 2 und 3) gleichzeitig im Projekt stecken.

## Fehler und Lösungen

### `Ungültige Domain: muss eine private Top-Level-Domain sein`

- **Wo:** Google Cloud Console, Branding, „Autorisierte Domain“ mit `tages-dashboard-iota.vercel.app`.
- **Ursache:** `vercel.app` steht auf der Public Suffix List.
- **Lösung:** keine gratis. Nur eine eigene Domain hilft, die Schritte sind deshalb zurückgestellt (ADR 0016).
- **Prüfen:** Eine eigene Domain als autorisierte Domain eintragen, die rote Meldung verschwindet.

### `Für den Wechsel der Anwendung in den externen Produktionsmodus sind … URLs für die Startseite und die Datenschutzerklärung erforderlich`

- **Wo:** Google Cloud Console, Zielgruppe, „App veröffentlichen“, nachdem die Links geleert waren.
- **Ursache:** Der Produktionsmodus verlangt die Links, und deren Domain muss autorisiert sein.
- **Lösung:** wie oben.
- **Prüfen:** „App veröffentlichen“ geht durch.

### `unknown shorthand flag: 'q' in -q`

- **Wo:** `gh pr checkout -q 109`.
- **Ursache:** `gh pr checkout` hat keinen Schalter `-q`.
- **Lösung:** ohne `-q` aufrufen und die Ausgabe mit `>/dev/null` verwerfen.
- **Prüfen:** `gh pr checkout 109 >/dev/null 2>&1 && git branch --show-current`.

### `Top-level await is currently not supported with the "cjs" output format`

- **Wo:** Gegenprobe mit `npx tsx -e 'const a = await import(…)'`.
- **Ursache:** `tsx -e` übersetzt in CommonJS, dort gibt es kein `await` auf oberster Ebene.
- **Lösung:** in eine async-Funktion packen: `(async () => { … })()`.
- **Prüfen:** Die Probe gibt `lädt: function 3 Exporte` aus.

## Aus dem Chat

-

## Offene Fragen

- Eigene Domain für die Schritte: wann und welche (z. B. `.de` für mehrere Jahre im Voraus).
- Das Logo für den Zustimmungsbildschirm liegt als PNG in `~/Downloads/heute-logo-120.png`. Ob ein Logo eine Prüfung durch Google
  auslöst, ist nicht nachgelesen.

## Nächste Schritte

1. Fragen, was als neue Phase ansteht (Kandidaten unter „Später“ in der Projektvision). Die Live-Abnahmen Formel 1 und NFL sind laut
   Entwickler erledigt (in den Plänen nachgetragen).
