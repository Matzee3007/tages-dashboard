---
titel: "ADR 0016: Schritte über die Google Health API statt Kurzbefehl"
status: akzeptiert
erstellt: 2026-12-01
tags: [adr, architektur, schritte, datenquelle]
---

# ADR (Architectural Decision Record) 0016: Schritte über die Google Health API statt Kurzbefehl

## Kontext

Phase 4 sah vor, dass ein iPhone-Kurzbefehl die Schritte aus Apple Health an einen eigenen Eingang der App schickt
([[projects/tages-dashboard/docs/adr/0001-stack|ADR 0001]], Prinzip 2 der `CLAUDE.md`). Am 2026-12-01 stellte sich heraus: Der
Entwickler nutzt nicht Apple Health. Seine Schritte zählt eine Fitbit oder Pixel Watch, sie landen in der Google Health App auf dem
iPhone. Ein Kurzbefehl kann diese Daten nicht lesen.

Googles Doku (gelesen am 2026-12-01 vom Agent `quellen-leser`, developers.google.com/health):

- Die alte Fitbit Web API ist seit dem 2026-11-02 abgeschaltet. Die Nachfolgerin ist die **Google Health API**
  (`health.googleapis.com/v4`), Anmeldung über OAuth von Google.
- Schritte: Scope `googlehealth.activity_and_fitness.readonly`. `dailyRollUp` liefert Tagessummen in Ortszeit (bis 90 Tage je
  Anfrage), `rollUp` den Verlauf über den Tag.
- Unverifizierte Apps dürfen bis zu 100 Nutzer haben. Die bezahlte Prüfung (CASA) braucht es erst für öffentliche Apps. Preise für
  Abrufe nennt die Doku nicht. Grenze: 300 Anfragen pro Minute und Nutzer.
- Im Testmodus des Zustimmungsbildschirms laufen Refresh-Tokens nach **7 Tagen** ab, im Produktionsmodus erst nach Widerruf oder etwa
  6 Monaten ohne Nutzung. Ob eine unverifizierte App mit diesen Scopes auf „In Production“ gestellt werden darf, sagt die Doku nicht
  eindeutig.
- Die Daten kommen erst an, wenn die Google Health App synchronisiert (etwa alle 15 Minuten).

## Entscheidung

Der **Server holt die Schritte über die Google Health API** (Pull statt Push). Der Entwickler verbindet sein Google-Konto einmal über
OAuth, angestoßen von einer Seite hinter dem Login. Der Refresh-Token liegt geheim in Supabase. Die OAuth-App bei Google bleibt
unverifiziert und hat nur den einen Nutzer.

Eine wöchentliche Neuanmeldung (Testmodus) lehnt der Entwickler ab. Deshalb ist der **Produktionsmodus ohne Verifizierung Bedingung**.
Er wird vor dem Plan von Phase 4 in der Google Cloud Console geprüft. Geht er nicht, wird diese Entscheidung neu aufgerollt.

## Alternativen

- **Kurzbefehl mit Apple Health (bisheriger Plan):** Apple Health hat die Daten der Uhr nicht.
- **Brücken-App, die Fitbit nach Apple Health kopiert, dann Kurzbefehl:** hängt an einer weiteren fremden App und ist anfällig.
  Erste Wahl, falls der Produktionsmodus nicht geht.
- **Schritte, die das iPhone selbst zählt:** andere Zahlen als auf der Uhr.
- **Testmodus mit Neuanmeldung alle 7 Tage:** vom Entwickler als zu lästig abgelehnt.
- **Webhooks von Google:** Zustellung nur „best effort“, die Meldung enthält keine Werte. Für einen Nutzer reicht Abfragen.

## Konsequenzen

- Der **Eingang für den Kurzbefehl entfällt**, damit auch seine Ausnahme vom Login und sein eigener Schlüssel (Prinzip 2,
  [[projects/tages-dashboard/docs/adr/0002-login-nur-auf-dem-server|ADR 0002]]). Neu ist die Rücksprungadresse von OAuth. Sie liegt
  hinter dem Login.
- Neue Geheimnisse: Client-ID und Client-Secret von Google in `.env.local` und bei Vercel, der Refresh-Token in Supabase. Phase 4
  bringt damit die ersten eigenen Tabellen (Erinnerung: lokale Supabase über Docker in `docs/Tools für später.md`).
- Neues Lernthema OAuth statt „Daten per Kurzbefehl schicken“.
- Vorher muss der Entwickler sich in der Google Health App anmelden und das Fitbit-Konto verknüpfen, sonst `400 ACCOUNT_NOT_LINKED`.
- Die Schritte sind bis etwa 15 Minuten alt, je nachdem, wann die Google Health App auf dem iPhone synchronisiert.
- Die Nutzungsbedingungen verlangen, Daten in der Feinheit zu speichern, in der man sie abruft. Wer Minutenwerte holt, speichert nicht nur
  Tagessummen.
- Die Google Health API ist neu (v4, Abschaltung der Vorgängerin erst seit November 2026). Änderungen sind wahrscheinlich, die
  Tool-Notiz muss sie nachhalten.

## Nachtrag 2026-12-03: zurückgestellt

Der Test in der Google Cloud Console (2026-12-02) zeigt: Für „In Production“ verlangt Google einen App-Namen, eine Support-E-Mail und
Links zu Startseite und Datenschutzerklärung. Deren Domain muss autorisiert sein, und `tages-dashboard-iota.vercel.app` lehnt Google ab
(„muss eine private Top-Level-Domain sein“), weil `vercel.app` auf der Public Suffix List steht. Eine Brücken-App von Fitbit nach Apple
Health gibt es laut Entwickler nicht mehr.

Der Entwickler will vorerst keine eigene Domain kaufen (Domains gibt es nur zur Miete, höchstens 10 Jahre im Voraus). Die Schritte
wandern deshalb in der Roadmap nach „Später“. Die Entscheidung für die Google Health API bleibt bestehen. Wieder aufgreifen, sobald eine
eigene Domain in Frage kommt (dann eigenes ADR, Ausnahme von „Erst gratis“). Das Google-Cloud-Projekt `tages-dashboard` bleibt im
Testmodus angelegt.
