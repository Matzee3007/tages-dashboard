import { Logo } from "@/lib/kacheln/fussball/ansicht";
import { spieltagTag } from "@/lib/kacheln/fussball/spieltag";
import type { Partie, TeamStand } from "@/lib/kacheln/fussball/typen";
import {
  baumSpalten,
  hatBaum,
  nachAnstoss,
  type BaumSpalte,
} from "@/lib/kacheln/pokal/runden";
import type { PokalDaten } from "@/lib/kacheln/pokal/typen";
import { tageText, uhrzeit } from "@/lib/zeit";

// Turnierbaum über die ganze Breite (Mock vom 2026-12-29, Variante A).

const HINWEIS = "max-w-[66ch] px-[18px] pb-4 text-[13px] text-gedaempft";

export const anzahl = (zahl: number) =>
  `${zahl} ${zahl === 1 ? "Partie" : "Partien"}`;

const istMein = ({ heim, gast }: Partie, meinTeam: string[]) =>
  meinTeam.includes(heim.id) || meinTeam.includes(gast.id);

function TeamZeile({
  team,
  mein,
  verlierer,
  live,
}: {
  team: TeamStand;
  mein: boolean;
  verlierer: boolean;
  live: boolean;
}) {
  return (
    <span
      data-verlierer={verlierer || undefined}
      className={`flex h-[23px] items-center gap-[7px] ${
        verlierer ? "font-medium text-gedaempft" : "font-[650]"
      }`}
    >
      <Logo url={team.logo} />
      <span className={`flex-1 truncate ${mein ? "text-akzent" : ""}`}>
        {team.name}
      </span>
      {team.tore !== null && (
        <span className={live ? "text-akzent" : ""}>{team.tore}</span>
      )}
    </span>
  );
}

function Platz({
  partie,
  meinTeam,
}: {
  partie: Partie | null;
  meinTeam: string[];
}) {
  if (!partie) {
    return (
      <span className="rounded-xl border border-dashed border-grenze px-2.5 py-[15px] text-center text-[13px] text-gedaempft">
        wird ausgelost
      </span>
    );
  }
  const live = partie.status === "laeuft";
  const offen = live || partie.status === "vorher";
  const klein =
    partie.status === "vorher"
      ? `${tageText([spieltagTag(partie)])}, ${uhrzeit(partie.anstoss)}`
      : partie.status === "abgesagt"
        ? "abgesagt"
        : live
          ? ["läuft", partie.minute].filter(Boolean).join(" · ")
          : partie.zusatz;
  const zeile = (seite: "heim" | "gast") => (
    <TeamZeile
      team={partie[seite]}
      mein={meinTeam.includes(partie[seite].id)}
      verlierer={partie.sieger !== undefined && partie.sieger !== seite}
      live={live}
    />
  );
  const grund = !offen
    ? ""
    : istMein(partie, meinTeam)
      ? "bg-akzent/13"
      : "bg-flaeche";
  return (
    <span
      className={`flex min-w-0 flex-col rounded-xl px-2.5 text-[13.5px] ${offen ? "py-[9px]" : "py-[3px]"} ${grund}`}
    >
      {zeile("heim")}
      {zeile("gast")}
      {klein && (
        <span
          className={`text-[12px] ${live ? "text-akzent" : "text-gedaempft"} ${offen ? "mt-0.5" : "text-right"}`}
        >
          {klein}
        </span>
      )}
    </span>
  );
}

// Alle Zeilen einer Spalte sind gleich hoch, ein Platz ist also genau so hoch wie die zwei davor. Deshalb treffen die Linien
// bei 25 % und 75 % die Mitte der beiden Partien.
function Spalte({
  spalte: { name, plaetze, verbunden },
  meinTeam,
}: {
  spalte: BaumSpalte;
  meinTeam: string[];
}) {
  return (
    <div className="flex min-w-0 flex-col">
      <span aria-hidden className="px-2.5 pb-2.5 text-[13px] font-[650]">
        {name}
      </span>
      <ol aria-label={name} className="grid flex-1 auto-rows-fr">
        {plaetze.map((partie, index) => (
          <li
            key={partie?.id ?? `offen-${index}`}
            className="relative flex flex-col justify-center py-1"
          >
            {verbunden && (
              <span aria-hidden>
                <span className="absolute inset-y-1/4 -left-6 w-3 rounded-r-[7px] border border-l-0 border-grenze" />
                <span className="absolute top-1/2 -left-3 w-3 border-t border-grenze" />
              </span>
            )}
            <Platz partie={partie} meinTeam={meinTeam} />
          </li>
        ))}
      </ol>
    </div>
  );
}

// „3. Runde“ → „3. R“, damit sechs Spalten aufs iPhone passen.
const KURZ: Record<string, string> = {
  Achtelfinale: "AF",
  Viertelfinale: "VF",
  Halbfinale: "HF",
};
const kurzname = (name: string) => KURZ[name] ?? name.replace("Runde", "R");

// Vor dem Achtelfinale sind es zu viele Partien für Namen: ein Strich je Partie.
function Striche({
  daten: { runden, stricheAb, meinTeam },
}: {
  daten: PokalDaten;
}) {
  const gezeigt = runden.slice(
    runden.findIndex(({ slug }) => slug === stricheAb),
  );
  const meine = gezeigt
    .flatMap(({ gespielt }) => gespielt)
    .find((partie) => istMein(partie, meinTeam));
  const team =
    meine && (meinTeam.includes(meine.heim.id) ? meine.heim : meine.gast);
  return (
    <>
      <ol className="flex gap-2 px-[18px] pt-3 pb-3.5 @[600px]:gap-3">
        {gezeigt.map(({ slug, name, partien, gespielt }) => {
          const sortiert = nachAnstoss(gespielt);
          return (
            <li
              key={slug}
              aria-label={`${name}, ${anzahl(partien)}`}
              className="min-w-0 flex-1"
            >
              <span className="block text-[13px] font-[650] whitespace-nowrap">
                <span className="@[600px]:hidden">{kurzname(name)}</span>
                <span className="hidden @[600px]:inline">{name}</span>
              </span>
              <span className="block text-[12px] whitespace-nowrap text-gedaempft">
                {partien}
                <span className="hidden @[600px]:inline">
                  {partien === 1 ? " Partie" : " Partien"}
                </span>
              </span>
              <span className="mt-2.5 flex h-[166px] max-w-24 flex-col justify-center gap-[3px]">
                {Array.from({ length: partien }, (_, index) => {
                  const partie = sortiert[index];
                  const mein = !!partie && istMein(partie, meinTeam);
                  return (
                    <span
                      key={index}
                      data-testid="strich"
                      data-mein-team={mein || undefined}
                      className={`rounded-[1px] ${
                        mein
                          ? "h-1 bg-akzent"
                          : partie
                            ? "h-0.5 bg-lesetext"
                            : "h-0.5 bg-rauch"
                      }`}
                    />
                  );
                })}
              </span>
            </li>
          );
        })}
      </ol>
      <p className={HINWEIS}>
        Ein Strich ist eine Partie{team && `, orange ist die von ${team.name}`}.
        Graue Runden sind noch nicht ausgelost. Teamnamen gibt es ab den letzten
        16 Teams.
      </p>
    </>
  );
}

export function Turnierbaum({ daten }: { daten: PokalDaten }) {
  if (!hatBaum(daten.runden)) return <Striche daten={daten} />;
  const spalten = baumSpalten(daten.runden);
  const offen = spalten.some(({ plaetze }) => plaetze.includes(null));
  return (
    <>
      {/* Am iPhone wischt man nur den Baum seitlich, nicht die Seite. tabIndex: auch mit der Tastatur scrollbar. */}
      <div
        tabIndex={0}
        role="group"
        aria-label="Turnierbaum, seitlich scrollbar"
        className="overflow-x-auto [scrollbar-width:none]"
      >
        <div className="grid min-w-[760px] grid-cols-[1.15fr_1.15fr_1fr_1fr] gap-x-6 pr-[18px] pl-2 pt-2.5 pb-3.5">
          {spalten.map((spalte) => (
            <Spalte
              key={spalte.name}
              spalte={spalte}
              meinTeam={daten.meinTeam}
            />
          ))}
        </div>
      </div>
      {offen && (
        <p className={HINWEIS}>
          Jede Runde wird neu ausgelost, Linien gibt es erst nach der Auslosung.
        </p>
      )}
    </>
  );
}
