import { useState } from "react";
import type { Zone } from "@/lib/einstellungen";
import {
  AufklappKnopf,
  Legende,
  MEIN_TEAM_GRUND,
  TageListe,
  Team,
  zoneVon,
} from "@/lib/kacheln/fussball/ansicht";
import { kurzerAusschnitt } from "@/lib/kacheln/fussball/spieltag";
import type { TeamStand } from "@/lib/kacheln/fussball/typen";
import { Flaeche, KleineUeberschrift } from "@/lib/kacheln/flaeche";
import { bilanz } from "@/lib/kacheln/nfl/kurz";
import type { NflDaten, NflZeile } from "@/lib/kacheln/nfl/typen";
import { tageText } from "@/lib/zeit";

// Ist Mein Team spielfrei, steht die Zeile oben und orange, sonst klein am Ende (Mock NFL).
function Spielfrei({ teams, mein }: { teams: TeamStand[]; mein: boolean }) {
  if (teams.length === 0) return null;
  return (
    <p
      data-mein-team={mein || undefined}
      className={`border-t border-rand px-[18px] py-2 text-[12.5px] ${
        mein ? `${MEIN_TEAM_GRUND} font-[650] text-akzent` : "text-gedaempft"
      }`}
    >
      Spielfrei: {teams.map((team) => team.name).join(", ")}
    </p>
  );
}

// Playoffs: Partien, deren Teams noch nicht feststehen, als ein Satz statt als Zeilen mit Platzhaltern (Plan NFL-Playoffs).
function OffenePartien({ anzahl }: { anzahl: number }) {
  if (anzahl === 0) return null;
  return (
    <p className="border-t border-rand px-[18px] py-2 text-[12.5px] text-gedaempft">
      {anzahl === 1
        ? "1 Partie steht noch nicht fest"
        : `${anzahl} Partien stehen noch nicht fest`}
    </p>
  );
}

// Die Linie steht nur in der Conference nach Seed 7: Bis dorthin reicht es für die Playoffs (Plan NFL, Mock).
const PLAYOFF_SEEDS = 7;

// Die Conference zuerst kurz: Seed 1 und Mein Team mit Nachbarn (ADR 0015).
const CONFERENCE_KURZ = 4;

function Tabelle({
  name,
  zeilen,
  meinTeam,
  zonen,
  mitLinie,
}: {
  name: string;
  zeilen: (NflZeile | null)[];
  meinTeam: string[];
  zonen: Zone[];
  mitLinie: boolean;
}) {
  return (
    <table aria-label={name} className="w-full border-collapse text-[13.5px]">
      <caption className="mb-1 text-left text-[12.5px] font-[650] text-gedaempft">
        {name}
      </caption>
      <thead>
        <tr className="text-[11.5px] text-rauch">
          <th className="pb-1 text-left font-medium">Seed</th>
          <th className="pb-1 text-left font-medium">Team</th>
          <th className="pb-1 text-right font-medium">W–L</th>
        </tr>
      </thead>
      <tbody>
        {zeilen.map((zeile, index) => {
          if (!zeile) {
            return (
              <tr key={`luecke-${index}`}>
                <td
                  colSpan={3}
                  className="h-4 text-center text-xs tracking-[.3em] text-rauch"
                >
                  ···
                </td>
              </tr>
            );
          }
          const mein = meinTeam.includes(zeile.id);
          const zone =
            zeile.seed === null ? undefined : zoneVon(zonen, zeile.seed);
          const naechste = zeilen[index + 1];
          const linie =
            mitLinie &&
            !!naechste &&
            zeile.seed !== null &&
            zeile.seed <= PLAYOFF_SEEDS &&
            (naechste.seed ?? Infinity) > PLAYOFF_SEEDS;
          const zelle = `h-8 py-[3px] ${mein ? MEIN_TEAM_GRUND : ""} ${
            linie ? "border-b border-b-grenze" : ""
          }`;
          return (
            <tr
              key={zeile.id}
              data-seed={zeile.seed ?? undefined}
              data-mein-team={mein || undefined}
              data-linie={linie || undefined}
            >
              <td
                className={`${zelle} w-12 text-[12.5px] font-semibold text-gedaempft`}
              >
                <span className="flex items-center gap-[9px]">
                  <span
                    aria-hidden
                    className="h-[18px] w-[3px] rounded-[2px]"
                    style={{ background: zone?.farbe ?? "transparent" }}
                  />
                  {zeile.seed ?? "–"}
                </span>
              </td>
              <td className={`${zelle} max-w-0`}>
                <Team team={{ ...zeile, tore: null }} mein={mein} />
              </td>
              <td className={`${zelle} w-14 pr-1 text-right font-[720]`}>
                {bilanz(zeile)}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export function NflAnsicht({
  daten,
  ebene = 4,
  jetzt = new Date(),
}: {
  daten: NflDaten;
  ebene?: 3 | 4;
  jetzt?: Date;
}) {
  const [mehr, setMehr] = useState(false);
  const als = ebene === 3 ? "h3" : "h4";
  const tage = daten.tage.length > 0 ? ` · ${tageText(daten.tage)}` : "";
  const meinSpielfrei = daten.spielfrei.some((team) =>
    daten.meinTeam.includes(team.id),
  );
  const spielfrei = <Spielfrei teams={daten.spielfrei} mein={meinSpielfrei} />;
  const conference =
    daten.conference &&
    (mehr
      ? daten.conference
      : kurzerAusschnitt(daten.conference, daten.meinTeam, CONFERENCE_KURZ));
  // Aussehen H3 (ADR 0015): eigene Flächen für Woche und Tabelle.
  return (
    <div className="grid items-start gap-[22px] @[760px]:grid-cols-2">
      <Flaeche>
        <KleineUeberschrift als={als}>
          {daten.titel}
          {tage}
        </KleineUeberschrift>
        {meinSpielfrei && spielfrei}
        <TageListe
          partien={daten.partien}
          meinTeam={daten.meinTeam}
          jetzt={jetzt}
          ganzText={daten.playoffs ? "Ganze Runde" : "Ganze Woche"}
        />
        <OffenePartien anzahl={daten.offen} />
        {!meinSpielfrei && spielfrei}
      </Flaeche>
      <Flaeche>
        <KleineUeberschrift als={als}>Tabelle</KleineUeberschrift>
        {daten.division === null || conference === null ? (
          <p className="px-[18px] pb-3.5 text-[13.5px] text-gedaempft">
            Tabelle gerade nicht erreichbar
          </p>
        ) : (
          <>
            <div className="flex flex-col gap-3 px-[18px] pt-1 pb-2.5">
              <Tabelle
                name={daten.divisionName}
                zeilen={daten.division}
                meinTeam={daten.meinTeam}
                zonen={daten.zonen}
                mitLinie={false}
              />
              <Tabelle
                name={daten.divisionName.split(" ")[0]}
                zeilen={conference}
                meinTeam={daten.meinTeam}
                zonen={daten.zonen}
                mitLinie
              />
              <Legende zonen={daten.zonen} />
            </div>
            {(daten.conference?.length ?? 0) > CONFERENCE_KURZ && (
              <AufklappKnopf
                text="Mehr Plätze"
                offen={mehr}
                umschalten={() => setMehr((m) => !m)}
              />
            )}
          </>
        )}
      </Flaeche>
    </div>
  );
}
