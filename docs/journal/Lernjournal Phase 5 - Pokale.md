---
titel: Lernjournal Phase 5 - Pokale
status: aktiv
phase: 5
erstellt: 2026-12-29
tags: [lernjournal, phase-5, espn, tdd, dependabot, plan-pruefer, react]
---

# Lernjournal Phase 5: Pokale

Fortsetzung von
[[projects/tages-dashboard/docs/journal/Lernjournal 2026-12-28 - Dependabot und NFL-Playoffs|Lernjournal 2026-12-28 - Dependabot und NFL-Playoffs]].
Gehört zu [[projects/tages-dashboard/docs/Projektvision|Projektvision]].

## Erledigt

- [x] Dependabot-PR #143 gemergt (`supabase-js` 2.121.0, `plugin-react` 6.4.0), CI und `checks.sh` grün.
- [x] KI-News angesehen (Entwickler): TLDR AI ist gelbgrün. „Claude Updates“ zeigt „zuletzt vor 7 Tagen“, weil der letzte Eintrag im Feed vom
  22. Dezember ist. Kein Fehler.
- [x] Phase 5 gewählt, Mock und Plan freigegeben ([[projects/tages-dashboard/docs/plaene/2026-12-29-pokale|Plan]]).
- [x] Kacheln DFB-Pokal und FA Cup mit Turnierbaum gebaut und gemergt (PR #144,
  [[projects/tages-dashboard/docs/adr/0018-pokale-als-eigene-kachel-art|ADR 0018]]). `/code-review low` ohne Funde.
- [x] Logos für dunklen Grund in allen Fußball-Kacheln.
- [ ] Login in der veröffentlichten App mit dem neuen `supabase-js`: vom Entwickler noch nicht bestätigt.
- [ ] Abnahme der Pokale live: 8. und 9. Januar, 3. Februar 2027.
- [ ] K.-o.-Phase der Champions League (letzter Schritt der Phase, eigener Plan).

## Entscheidungen

| Art | Entscheidung | Warum | Wer |
|---|---|---|---|
| Produkt | Phase 5 sind weitere Wettbewerbe: DFB-Pokal und FA Cup | Auswahl aus „Später“ in der Projektvision | Entwickler |
| Produkt | FA Cup zeigt alle Partien, auch die 32 der 3. Runde | ADR 0018 | Entwickler |
| Produkt | „Jetzt live“ zeigt aus einem Pokal nur Mein Team | ADR 0018 | Entwickler |
| Produkt | Keine KI-Spielberichte für Pokalspiele | ADR 0018 | Entwickler |
| Produkt | K.-o.-Phase der Champions League als letzter Schritt der Phase 5, mit eigenem Plan | die Ligaphase endet erst am 27. Januar | Entwickler |
| Produkt | „Claude Updates“ bleibt, wie es ist | der Feed hat nichts Neueres | Entwickler |
| Design | Turnierbaum statt Tabelle, Mock Variante A (großer Baum) | ADR 0018 | Entwickler |
| Design | Logos für dunklen Grund auch in den bestehenden Fußball-Kacheln | einzelne Logos waren auf dunklem Grund kaum zu sehen | Entwickler |
| Technik | Eigene Kachel-Art `pokal`, zwei Jahresabrufe von ESPN je Pokal | ADR 0018 | Entwickler |
| Prüfen | Kacheln einzeln mit echten Daten bei 830 und 390 Pixeln angesehen, statt der App bei 1280 und 390 wie im Plan | die App liegt hinter dem Login | ungefragt |
| Prüfen | Einige Tests bleiben in `pokal-kurz.test.ts`, der Plan nannte andere Dateien | die verlangten Fälle sind abgedeckt | ungefragt |

## Befehle: Pokale bei ESPN ansehen

```bash
/usr/bin/curl -s --compressed 'https://site.api.espn.com/apis/site/v2/sports/soccer/ger.dfb_pokal/scoreboard?dates=2027&limit=400'
```

- Gibt alle Partien eines Kalenderjahres. Mehr in [[projects/tages-dashboard/docs/tools/ESPN|ESPN]].

## Befehle: PR prüfen und mergen

```bash
gh pr checks 144 --watch --interval 10
gh pr merge 144 --merge --delete-branch --match-head-commit <sha>
git ls-remote --heads origin feature/pokale
```

- `gh pr checks --watch`: wartet, bis alle Prüfungen fertig sind.
- `gh pr merge … --delete-branch`: mergt und löscht den Branch lokal und bei GitHub.
- `git ls-remote --heads`: fragt GitHub direkt. Leere Ausgabe heißt: Der Branch ist weg.

## Neu gelernt

### Kalenderjahr ist nicht Saison

Ein Jahresabruf enthält zwei Saisons. Erst `season.year` je Partie sagt, zu welcher sie gehört. Für eine ganze Saison braucht es deshalb zwei
Abrufe und einen Filter.

### Rückfall bei Bildern

ESPN hat nicht für jedes Team ein Logo für dunklen Grund. Schlägt das Laden fehl, meldet der Browser das am Bild (`onError`). Dann lädt die
Kachel das normale Logo und blendet es erst aus, wenn auch das fehlt.

### Bilder zeigen, was Tests nicht sehen

Alle Tests waren grün, aber die Bilder der Kacheln zeigten eine helle Bildlaufleiste unter dem Baum, zu wenig Rand rechts und einen Umbruch
in „4 Partien“.

### Veraltete Branch-Einträge

`git branch -a` zeigt Branches von GitHub aus dem Gedächtnis von Git. Gelöschte bleiben stehen, bis `git fetch --prune` aufräumt.

## Fehler und Lösungen

### Vier rote Tests nach dem Einbau der neuen Kacheln

- **Wo:** `api-kacheln.test.ts` und `fussball-quellen.test.ts`, nach dem Eintragen von `dfb-pokal` und `fa-cup`.
- **Ursache:** Die Tests griffen über feste Plätze in der Liste auf Kacheln zu, die Reihenfolge hatte sich geändert.
- **Lösung:** Erwartungen an die im Plan festgelegte Reihenfolge angepasst.
- **Prüfen:** `npx vitest run api-kacheln fussball-quellen`

### Test ruft das echte ESPN ab

- **Wo:** `api-kacheln.test.ts`, nach dem Anschluss der Pokale.
- **Ursache:** Für `ladePokal` fehlte eine Attrappe (Mock), der Test lief ins Netz.
- **Lösung:** `ladePokal` im Test ersetzt.
- **Prüfen:** `npx vitest run api-kacheln`

## Aus dem Chat

-

## Offene Fragen

- Eigene Domain für die Schritte: weiter offen (Journal vom 2026-12-03).

## Nächste Schritte

1. Login und Pokal-Kacheln in der veröffentlichten App ansehen.
2. NFL (Woche 18, Wild Card) und Pokale live abnehmen.
3. Plan für die K.-o.-Phase der Champions League schreiben.
