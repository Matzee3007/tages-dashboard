import type { PokalEinstellung } from "@/lib/einstellungen";
import { holeJson, NORMAL_SEKUNDEN } from "@/lib/kacheln/fussball/abruf";
import { espnAdresse } from "@/lib/kacheln/fussball/espn";
import { sortierePartien, spieltagTag } from "@/lib/kacheln/fussball/spieltag";
import {
  leseRunden,
  saisonVon,
  tageVon,
  waehleRunde,
} from "@/lib/kacheln/pokal/runden";
import type { PokalDaten } from "@/lib/kacheln/pokal/typen";

// Zwei Jahresabrufe liefern alle Runden der Saison. Läuft eine Partie, kommt nur ihr Tag frisch dazu (ADR 0018).
export async function ladePokal(
  einstellung: PokalEinstellung,
  jetzt: Date,
): Promise<PokalDaten> {
  const adresse = `${espnAdresse("scoreboard", einstellung.espn)}?dates=`;
  const saison = saisonVon(jetzt);
  const jahre = await Promise.all(
    [saison, saison + 1].map((jahr) =>
      holeJson(
        `${adresse}${jahr}&limit=400`,
        { sekunden: NORMAL_SEKUNDEN, etikett: einstellung.id },
        jetzt,
      ),
    ),
  );
  let runden = leseRunden(jahre, saison, einstellung, jetzt);

  const liveTage = new Set(
    runden
      .flatMap((runde) => runde.gespielt)
      .filter((partie) => partie.status === "laeuft")
      .map(spieltagTag),
  );
  if (liveTage.size > 0) {
    const frisch = await Promise.all(
      [...liveTage].map((tag) =>
        holeJson(`${adresse}${tag.replaceAll("-", "")}`, "frisch", jetzt),
      ),
    );
    runden = leseRunden([...frisch, ...jahre], saison, einstellung, jetzt);
  }

  const aktuell = waehleRunde(runden, jetzt);
  return {
    art: "pokal",
    titel: aktuell.name,
    tage: tageVon(aktuell),
    partien: sortierePartien(aktuell.gespielt, einstellung.meinTeam),
    runden,
    stricheAb: einstellung.stricheAb,
    meinTeam: einstellung.meinTeam,
  };
}
