---
titel: "ADR 0015: Aussehen H3 und Reiter Sport als Liste mit Detail"
status: akzeptiert
erstellt: 2026-11-30
tags: [adr, architektur, aussehen, kacheln]
---

# ADR (Architectural Decision Record) 0015: Aussehen H3 und Reiter Sport als Liste mit Detail

## Kontext

Nach Phase 3 stehen im Reiter Sport fünf Wettbewerbe untereinander, jeder mit ganzem Spieltag und Tabelle. Der Entwickler fand die UI am
2026-11-27 insgesamt nicht schön, am stärksten am Mac: „wirkt zu voll“. Seine Vorbilder sind Apple Sports und die Wetter-App von Apple. Das
Aussehen G (Karten im Stil von FotMob und Apple News) und die Reiter aus
[[projects/tages-dashboard/docs/adr/0014-reiter-mit-uebersicht|ADR 0014]] sind die Ausgangslage.

## Entscheidung

Variante H3 „Mischung“ aus dem Mock `assets/mocks/2026-11-27-aussehen-h.html`, gewählt am 2026-11-30:

- **Aussehen:** dunkler Grund mit sanftem Lichtschein, leicht durchscheinende Flächen mit weichen Ecken, kleine Überschriften in
  Großbuchstaben, große Spielstände. Orange bleibt für Live, Mein Team und „neu“.
- **„Heute“:** oben die laufenden Ereignisse als große Kacheln nebeneinander (iPhone: zum Wischen), darunter ruhige Listen: „Später und
  demnächst“, „Mein Team“ mit Platz je Wettbewerb, wenige neue KI-News.
- **Reiter Sport am Mac:** links die Liste der Wettbewerbe, je eine Zeile (laufende oder nächste Partie bzw. Session), rechts genau ein
  Wettbewerb im Detail. Beim Öffnen steht rechts der erste mit Live, sonst der mit der nächsten Partie von Mein Team, sonst der erste.
- **Reiter Sport am iPhone:** erst die Liste, ein Tipp öffnet den Wettbewerb mit „‹ Sport“ zurück.
- **Im Detail weniger auf einmal:** die Partien des Tages, der ganze Spieltag zum Aufklappen, ein kurzer Tabellen-Ausschnitt.

Die Reiter selbst (Heute, Sport, KI-News) und die Kurzfassung je Kachel-Art bleiben wie in ADR 0014. Die Wahl des Wettbewerbs ist wie der
Reiter ein Zustand derselben Seite, keine eigene Route.

## Alternativen

- **H1 „Sports“:** dunkel, alle fünf Wettbewerbe in zwei Spalten mit gekürzten Inhalten. Weniger Umbau, bleibt aber am Mac voller.
- **H2 „Wetter“:** farbiger Verlauf mit Glas-Kacheln, eine Information pro Kachel. Tabellen und Listen passen schlecht hinein.
- **G behalten, nur kürzen:** löst „zu voll“ nicht im Gesamteindruck, den der Entwickler ebenfalls kritisiert.

## Konsequenzen

- Jede Kachel-Art braucht zusätzlich eine **Kurzzeile** für die Liste im Reiter Sport (z. B. „Bayern 1:0 Paderborn · 11′“, „Rennen läuft“).
- Den Reiter Sport sieht man nicht mehr auf einen Blick ganz. Ein zweiter Wettbewerb kostet einen Klick.
- Die Flächen nutzen `backdrop-filter`. Ob das in Safari und der Mac-App (WebKit) gut aussieht, zeigt erst die Abnahme.
- Neue Kacheln außerhalb der Gruppe Sport (z. B. Schritte in Phase 4) bekommen ihren eigenen Reiter wie bisher.

## Nachtrag 2026-11-30: „Zuletzt“ in „Heute“

„Heute“ zeigt neben „Später und demnächst“ die Liste „Zuletzt“ mit den Ergebnissen von Mein Team aus den letzten 2 Tagen. So bleibt das
Ergebnis von gestern sichtbar, wie es ADR 0014 für Mein Team vorsah (Entscheidung des Entwicklers nach dem `plan-pruefer`).

## Nachtrag 2026-12-29: Runden der Pokale

Eine Pokalrunde mit höchstens 8 Partien steht im Detail ganz offen, bei mehr klappt jeder Tag einzeln auf
([[projects/tages-dashboard/docs/adr/0018-pokale-als-eigene-kachel-art|ADR 0018]]).
