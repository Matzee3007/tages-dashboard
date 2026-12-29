import {
  TEAMS_DFB_POKAL,
  TEAMS_FA_CUP,
  type PokalEinstellung,
} from "@/lib/einstellungen";

// Einstellungen der beiden Pokale für Tests, unabhängig von KACHELN.
export const DFB: PokalEinstellung = {
  id: "dfb-pokal",
  art: "pokal",
  titel: "DFB-Pokal",
  aussehen: { farbe: "#4F7F1B", kuerzel: "DFB" },
  gruppe: "Sport",
  espn: "ger.dfb_pokal",
  meinTeam: ["132"],
  teams: TEAMS_DFB_POKAL,
  runden: [
    { slug: "first-round", name: "1. Runde", partien: 32 },
    { slug: "second-round", name: "2. Runde", partien: 16 },
    { slug: "round-of-16", name: "Achtelfinale", partien: 8 },
    { slug: "quarterfinals", name: "Viertelfinale", partien: 4 },
    { slug: "semifinals", name: "Halbfinale", partien: 2 },
    { slug: "final", name: "Finale", partien: 1 },
  ],
  stricheAb: "first-round",
};

export const FA: PokalEinstellung = {
  id: "fa-cup",
  art: "pokal",
  titel: "FA Cup",
  aussehen: { farbe: "#C2397B", kuerzel: "FA" },
  gruppe: "Sport",
  espn: "eng.fa",
  meinTeam: ["359"],
  teams: TEAMS_FA_CUP,
  runden: [
    { slug: "first-round", name: "1. Runde", partien: 40 },
    { slug: "second-round", name: "2. Runde", partien: 20 },
    { slug: "third-round", name: "3. Runde", partien: 32 },
    { slug: "fourth-round", name: "4. Runde", partien: 16 },
    { slug: "fifth-round", name: "5. Runde", partien: 8 },
    { slug: "quarterfinals", name: "Viertelfinale", partien: 4 },
    { slug: "semifinals", name: "Halbfinale", partien: 2 },
    { slug: "final", name: "Finale", partien: 1 },
  ],
  stricheAb: "third-round",
};

// Eine nicht begonnene Partie, wie ESPN sie liefert.
export function rohePartie(
  id: string,
  date: string,
  slug: string,
  heim: [string, string],
  gast: [string, string],
) {
  const team = ([teamId, name]: [string, string], homeAway: string) => ({
    homeAway,
    score: "0",
    team: { id: teamId, shortDisplayName: name },
  });
  return {
    id,
    date,
    season: { year: 2026, slug },
    status: {
      displayClock: "0'",
      type: { state: "pre", name: "STATUS_SCHEDULED" },
    },
    competitions: [{ competitors: [team(heim, "home"), team(gast, "away")] }],
  };
}
