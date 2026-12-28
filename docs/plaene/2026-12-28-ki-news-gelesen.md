---
titel: "Plan: KI-News als gelesen markieren"
status: abgeschlossen
erstellt: 2026-12-28
tags: [plan, ki-news, supabase]
---

# Plan: KI-News als gelesen markieren

**Ziel:** Gelesene Meldungen der KI-News sind auf allen Geräten blasser, nicht mehr „Neu“ und nicht mehr in „Heute“.

**Vorgehen:** Eine Tabelle `gelesen` in Supabase merkt sich Links. Der Server hängt `gelesen` an die Meldungen, eine neue Schnittstelle
`PUT /api/gelesen` schreibt. Der Browser zeigt einen Klick sofort und verwirft ihn wieder, wenn das Speichern scheitert.

**Technik:** Next.js Route Handler, Supabase (Postgres mit RLS), React, Vitest. Keine neue Abhängigkeit.

**Anforderung:** Gespräch vom 2026-12-28, [[projects/tages-dashboard/docs/adr/0017-gelesen-in-supabase|ADR 0017]], Mock
`assets/mocks/2026-12-28-ki-news-gelesen.html` (Variante A).

## Feste Vorgaben

- RLS für die neue Tabelle, Zugriff nur für die User UID aus `lib/besitzer.ts`. Kein Secret Key.
- Schreiben läuft über den Server, der Browser spricht nie direkt mit Supabase.
- Vor Next.js-Code die passende Seite in `node_modules/next/dist/docs/` lesen.
- Farben nur aus `app/globals.css`, Tippflächen mindestens 44 px.
- Vor jedem Commit `bash checks.sh`.

## Prüf-Schwerpunkte

- Eine Minutenabfrage, die vor dem Klick losging, kommt danach an: Die Meldung bleibt gelesen (Aufgabe 2).
- Speichern scheitert: Die Meldung wird wieder ungelesen, statt Erfolg vorzutäuschen (Aufgabe 3).
- Zusammenfassung zuklappen markiert nicht, nur Aufklappen (Aufgabe 3).
- Derselbe Link bei zwei Absendern ist bei beiden gelesen (Aufgabe 2).
- Ein Klick in „Heute“ lässt den Eintrag verschwinden, der Artikel öffnet sich trotzdem, auch am iPhone und in der Mac-App (Aufgabe 4, Abnahme).
- **Unsichtbar:** Ein Fremder ohne Anmeldung liest und schreibt nichts, weder in Supabase direkt noch über `/api/gelesen` (Aufgabe 1).
- **Ausfall:** Ist Supabase langsam oder weg, lädt die Kachel wie bisher, höchstens 2 s später (Aufgabe 1).

## Fremde Dienste

| Dienst | Timeout | Bei Ausfall | Grenze des Tarifs | Wiederholung | Bedingungen |
|---|---|---|---|---|---|
| Supabase | Lesen 2 s, Schreiben 5 s | Lesen: Meldungen ohne „gelesen“. Schreiben: 503, Klick wird zurückgenommen | 500 MB Datenbank | sicher, Anlegen und Löschen je Link sind wiederholbar | schon genutzt |

## Dateien

| Datei | Zuständig für |
|---|---|
| `supabase/gelesen.sql` (neu) | Tabelle und Zugriffsregeln |
| `lib/kacheln/ki-news/gelesen-speicher.ts` (neu) | Lesen und Schreiben in Supabase |
| `app/api/gelesen/route.ts` (neu) | Eingabe prüfen, speichern |
| `lib/kacheln/ki-news/feed.ts`, `kachel.ts` | Feld `gelesen` an der Meldung |
| `lib/kacheln/ki-news/gelesen-stand.ts` (neu) | Klicks im Browser, bis der Server sie bestätigt |
| `lib/kacheln/ki-news/kurz.ts` | Gelesenes zählt nicht als neu |
| `lib/kacheln/abruf.ts` | Aufruf der Schnittstelle |
| `lib/kacheln/ki-news/ansicht.tsx`, `lib/kacheln/heute.tsx`, `app/dashboard.tsx` | Kreis, blasse Meldung, Verdrahtung |

## Aufgaben

### Aufgabe 1: Speichern und Lesen auf dem Server

**Dateien:** Neu `supabase/gelesen.sql`, `lib/kacheln/ki-news/gelesen-speicher.ts`, `app/api/gelesen/route.ts`. Ändern `feed.ts`,
`kachel.ts`. Test `__tests__/gelesen-speicher.test.ts`, `__tests__/api-gelesen.test.ts` (neu), `ki-news-kachel.test.ts`, `proxy.test.ts`.

**Schnittstellen:** Liefert

```ts
// feed.ts, Typ Meldung: gelesen?: true
export async function leseGelesen(client: SupabaseClient, links: string[]): Promise<Set<string>>;
export async function setzeGelesen(client: SupabaseClient, link: string, gelesen: boolean): Promise<void>;
// PUT /api/gelesen, Body { link: string, gelesen: boolean } → 204, 400 (ungültig), 503 (Supabase scheitert)
```

- [x] **Schritt 1: `supabase/gelesen.sql`** nach dem Muster von `zusammenfassungen.sql`: `link text primary key`,
  `erstellt timestamptz not null default now()`, RLS an, Policies für `select`, `insert` und `delete`. Kein `update`.
  Mit dem Agent `supabase:rls-pruefer` prüfen.
- [x] **Schritt 2: Fehlschlagende Tests**
  - `setzeGelesen(…, true)` ruft `upsert({ link }, { onConflict: "link", ignoreDuplicates: true })`, `false` löscht mit `eq("link", link)`.
    Ein Fehler von Supabase wird geworfen.
  - Schnittstelle: gültig → 204. 400 ohne Schreiben bei kaputtem JSON, `gelesen: "ja"`, `link: "javascript:alert(1)"` und Link über
    2048 Zeichen. Supabase scheitert oder antwortet 5 s nicht → 503.
  - Kachel: Link in `gelesen` → Meldung hat `gelesen: true`, andere haben das Feld nicht. Scheitert nur `gelesen`, bleiben die
    Zusammenfassungen, und umgekehrt. Beide hängen → Kachel nach 2 s da.
  - Proxy: `/api/gelesen` ohne Sitzung und mit fremdem Konto → 401.
- [x] **Schritt 3:** `npx vitest run gelesen ki-news-kachel proxy` → die neuen Tests rot (die zum Proxy sind sofort grün, sie sichern
  den bestehenden Schutz)
- [x] **Schritt 4: Umsetzen.** `kachel.ts` liest beide Tabellen gleichzeitig, jede mit eigenem Fehlerfang.
- [x] **Schritt 5:** derselbe Befehl → grün, dann `bash checks.sh`, Commit „Store read news items“
- [x] **Schritt 6: Tabelle anlegen (nach Freigabe durch den Entwickler).** Er führt `supabase login` im eigenen Terminal aus, danach
  `supabase db query --linked --project-ref imebsydcnchziitgccxs -f supabase/gelesen.sql`. Als Fremder prüfen: `select` und
  `insert` scheitern mit `42501` (die Datei gibt `anon` keine Rechte, Fund des `rls-pruefer`). Weil auch ein fehlendes Recht des
  Besitzers so aussähe, als Besitzer anlegen, erneut anlegen, lesen und löschen.
  Erledigt am 2026-12-28, als Rollen in der Datenbank geprüft (`anon`, fremdes Konto, Besitzer), nicht über die REST-Schnittstelle:
  Den Schlüssel dafür sperrt der Geheimnisschutz.

### Aufgabe 2: Klicks sofort zeigen, Gelesenes nicht mehr zählen

**Dateien:** Neu `lib/kacheln/ki-news/gelesen-stand.ts`. Ändern `kurz.ts`. Test `__tests__/gelesen-stand.test.ts` (neu), `ki-news-kurz.test.ts`.

**Schnittstellen:** Nutzt `Meldung.gelesen`. Liefert

```ts
export type Klicks = Record<string, boolean>; // Link → gelesen, noch nicht vom Server bestätigt
export function mitKlicks(kacheln: KachelAnzeige[], klicks: Klicks): KachelAnzeige[];
export function offeneKlicks(kacheln: KachelAnzeige[], klicks: Klicks): Klicks; // ohne die, deren Stand der Server schon liefert
```

- [x] **Schritt 1: Fehlschlagende Tests**
  - `mitKlicks`: `{ [link]: true }` setzt `gelesen: true` bei beiden Absendern mit diesem Link, `false` entfernt das Feld. Andere
    Kachel-Arten und Kacheln ohne Daten bleiben gleich.
  - `offeneKlicks`: Server liefert denselben Stand → Klick entfällt. Server liefert den alten Stand → Klick bleibt.
  - `kiNewsKurz`: eine frische Meldung mit `gelesen: true` fehlt.
- [x] **Schritt 2:** `npx vitest run gelesen-stand ki-news-kurz` → rot
- [x] **Schritt 3: Umsetzen**
- [x] **Schritt 4:** derselbe Befehl → grün, `bash checks.sh`, Commit „Track read state in browser“

### Aufgabe 3: Kreis und blasse Meldungen

**Dateien:** Ändern `lib/kacheln/abruf.ts`, `ansicht.tsx`, `heute.tsx`, `app/dashboard.tsx`. Test `kacheln-abruf.test.ts`,
`ki-news-ansicht.test.tsx`, `page.test.tsx`.

**Schnittstellen:** Nutzt `PUT /api/gelesen`, `mitKlicks`, `offeneKlicks`. Liefert

```ts
export async function merkeGelesen(link: string, gelesen: boolean): Promise<boolean>; // false: nicht gespeichert
export type Markiere = (link: string, gelesen: boolean) => void; // in gelesen-stand.ts, Prop `markiere` von KiNewsAnsicht und Heute
```

- [x] **Schritt 1: Fehlschlagende Tests**
  - `merkeGelesen` schickt `PUT` mit `keepalive: true` (die Anfrage überlebt den Wechsel zum Artikel) und liefert bei 503 und bei
    Netzausfall `false`.
  - Ansicht: Klick auf Titel, „Zum Artikel“ und Aufklappen rufen `markiere(link, true)`, Zuklappen nicht. Der Kreis ist ein Knopf
    „Gelesen: <Titel>“ mit `aria-pressed` und ruft das Gegenteil des Stands. Gelesen: kein „Neu“, Titel in `text-gedaempft`.
    Eine schon gelesene Meldung wird beim Öffnen nicht noch einmal gespeichert.
  - Seite: Klick auf eine Meldung in „Heute“ → sie fehlt dort, die Zahl am Reiter sinkt. `merkeGelesen` liefert `false` → sie ist wieder da.
- [x] **Schritt 2:** `npx vitest run kacheln-abruf ki-news-ansicht page` → rot
- [x] **Schritt 3: Umsetzen.** Maße des Kreises aus dem Mock: Tippfläche 44 px, Kreis 22 px.
- [x] **Schritt 4:** derselbe Befehl → grün, `bash checks.sh`, Commit „Mark news items as read“

### Aufgabe 4: Doku und Abnahme

- [x] **Schritt 1: Doku.** Projektvision (Phase 4 in der Roadmap, Satz „Zum Start auch keine …“), Glossar („Gelesen“), `docs/tools/Supabase.md`
  (Tabelle, Gegenprobe), `docs/Tools für später.md` (Docker-Eintrag: Tabellen gibt es inzwischen).
- [x] **Schritt 2:** PR #141, `/code-review medium` (Datenbankrechte), Agent `plan-pruefer`. Sechs Funde, alle behoben:
  `offeneKlicks` aus Aufgabe 2 ist ersetzt durch `useGelesen` (`use-gelesen.ts`, eine Speicherung je Meldung) und `behalteGelesen` (Stand
  bei Ausfall), die Logik aus `app/dashboard.tsx` liegt jetzt dort. In „Heute“ zählt der zweite Klick eines Doppelklicks nicht.
- [x] **Schritt 3: Abnahme durch den Entwickler** auf Mac-App und iPhone: Meldung in „Heute“ öffnen → Artikel geht auf, Eintrag
  verschwindet. Auf dem anderen Gerät ist sie nach höchstens einer Minute blasser. Kreis antippen → wieder „Neu“.
