---
titel: "ADR 0017: Gelesene Meldungen in Supabase"
status: akzeptiert
erstellt: 2026-12-28
tags: [adr, architektur, ki-news, supabase]
---

# ADR (Architecture Decision Record) 0017: Gelesene Meldungen in Supabase

## Kontext

„Neu“ hängt bei den KI-News nur am Alter einer Meldung. Auch Gelesenes bleibt deshalb „Neu“ und steht weiter in „Heute“. Zum Start war
„als gelesen markieren“ ausgeschlossen (Projektvision), am 2026-12-28 wurde es als Phase 4 gewählt. Das Dashboard läuft auf Mac, iPhone
und iPad.

## Entscheidung

- **Speicherort:** eine Tabelle `gelesen` in Supabase, eine Zeile je gelesener Meldung (Link und Zeitpunkt). RLS (Row Level Security,
  Zugriffsregeln je Zeile): nur der Besitzer liest, legt an und löscht.
- **Auslöser:** Artikel öffnen oder Zusammenfassung aufklappen markiert die Meldung. Ein Kreis neben dem Titel hakt ohne Öffnen ab und
  macht es rückgängig (Mock `assets/mocks/2026-12-28-ki-news-gelesen.html`, Variante A).
- **Anzeige:** Gelesenes bleibt in der Kachel, wird blasser und verliert „Neu“. Aus „Heute“ und der Zahl am Reiter verschwindet es.

## Alternativen

- **Speicher des Browsers (`localStorage`):** ohne Datenbank, aber jedes Gerät hätte seinen eigenen Stand.
- **Nur automatisch oder nur per Knopf:** Uninteressantes bliebe ungelesen, oder jede Meldung kostete einen Tipp mehr.
- **Gelesenes ausblenden:** aufgeräumter, aber zum Wiederfinden bräuchte es eine weitere Ansicht.

## Konsequenzen

- Zum ersten Mal schreibt das Dashboard selbst in eine Tabelle, bisher schrieb nur der Mac (ADR 0010, ADR 0013).
- Ohne Supabase zeigt die Kachel alle Meldungen. Eine offene Seite behält den letzten bekannten Stand, nach dem Neuladen ist bis zur
  nächsten geglückten Abfrage nichts als gelesen markiert.
- Je Meldung läuft immer nur eine Speicherung. Danach gilt die nächste Abfrage, damit Änderungen anderer Geräte ankommen.
- Alte Zeilen werden nicht aufgeräumt, sie sind klein.
