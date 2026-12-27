---
titel: Skills
status: aktiv
erstellt: 2026-10-24
tags: [skills, claude-code]
---

# Skills

Skills, die nur dieses Projekt nutzt. Gehört zu [[projects/tages-dashboard/docs/Projektvision|Projektvision]], Subagents stehen in [[projects/tages-dashboard/docs/Agents|Agents]].
Sie liegen in `.claude/skills/<name>/SKILL.md` und sind im Repo versioniert.

## Für alle Projekte

Die Skills des Ecosystems (`journal`, `naechste-session`, `grill-with-docs`, `plan-schreiben`, `tdd`,
`fehler-diagnose`, `fertig-pruefen` …) sind hier ohne Zutun verfügbar. Katalog:
[[docs/Skills|Skills-Katalog]] (`~/claude-ecosystem/docs/Skills.md`).

## Im Einsatz

| Skill | Quelle | Seit | Wofür | Aufruf |
|---|---|---|---|---|
| `supabase-postgres-best-practices` | Stack-Paket `supabase` (Ecosystem, ADR 0032 dort) | 2026-12-28 | Regeln für SQL, Indizes und Rechte in Postgres | `supabase:supabase-postgres-best-practices` |

## Geplant

| Skill | Wann |
|---|---|

## Neuen Skill einführen

Ablauf und Regeln: [[docs/Skills|Skills-Katalog]], Abschnitt „Neuen Skill einführen“. Gilt ein Skill für alle
Projekte, gehört er ins Ecosystem, nicht hierher.
