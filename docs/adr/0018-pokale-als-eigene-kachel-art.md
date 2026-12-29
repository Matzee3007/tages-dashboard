---
titel: "ADR 0018: Pokale als eigene Kachel-Art, Runden aus Jahresabrufen"
status: akzeptiert
erstellt: 2026-12-29
tags: [adr, architektur, sport, pokal, espn]
---

# ADR (Architecture Decision Record) 0018: Pokale als eigene Kachel-Art, Runden aus Jahresabrufen

## Kontext

Phase 5 bringt DFB-Pokal und FA Cup. Ein Pokal hat Runden statt nummerierter Spieltage, keine Tabelle, Verlängerung und Elfmeterschießen.
Eine Runde kann sich über Wochen ziehen (Viertelfinale im DFB-Pokal: 2., 3., 9. und 10. Februar 2027). Der Kalender von ESPN nennt bei
beiden Pokalen nur Zeiträume der Runden, keine Tage mit Spielen.

## Entscheidung

- **Eigene Kachel-Art `pokal`** in `lib/kacheln/pokal/`. Sie nutzt den Leser `leseTag`, die Partiezeile und die Kurzfassung vom Fußball.
- **Quelle ESPN, zwei Abrufe je Pokal:** `?dates=<Jahr>&limit=400` für beide Kalenderjahre der Saison, 15 Minuten gespeichert. Gezählt
  werden nur Partien mit passendem `season.year`, die Runde steht in `season.slug`. Läuft eine Partie, kommt nur ihr Tag frisch dazu.
- **Turnierbaum statt Tabelle** (Mock `assets/mocks/2026-12-29-pokale.html`, Variante A): mit Teamnamen ab der Runde mit 8 Partien, davor
  ein Strich je Partie. Beide Pokale losen jede Runde neu aus, Linien gibt es deshalb nur zwischen ausgelosten Runden.
- **„Jetzt live“ in „Heute“ zeigt aus einem Pokal nur Mein Team**, weil im FA Cup viele Partien gleichzeitig laufen.

## Alternativen

- **Kachel-Art `fussball` erweitern:** weniger Dateien, aber Spieltag, Tabelle, Zonen und Spielplan müssten überall wahlfrei werden.
- **Ein Abruf je Monat:** kleinere Antworten, aber bis zu elf Abrufe je Saison und Pokal.
- **OpenLigaDB:** nennt Tage und Runden des DFB-Pokals. Für den FA Cup nicht geprüft, Ergebnisse kommen oft erst Stunden später (ADR 0009).
- **Baum B (zwei Runden neben den Partien) und C (Umschalter je Runde):** ruhiger, vom Entwickler zugunsten von A verworfen.

## Konsequenzen

- Die größte Antwort (FA Cup 2026, 123 Partien) hat 1,4 MB. Annahme: Next.js speichert Antworten bis 2 MB, größere würden bei jeder Anfrage
  neu geholt.
- Fällt eines der beiden Jahre aus, zeigt die Kachel den letzten Stand mit Fehlerhinweis statt eines halben Baums.
- KI-Spielberichte (ADR 0013) gibt es für Pokalspiele nicht.
- Die K.-o.-Phase der Champions League kann auf Runden und Baum aufbauen, braucht aber zusätzlich Hin- und Rückspiel.
