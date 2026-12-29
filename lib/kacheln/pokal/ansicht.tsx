import { useState } from "react";
import { Flaeche, KleineUeberschrift } from "@/lib/kacheln/flaeche";
import { nachTagen, PartieZeile } from "@/lib/kacheln/fussball/ansicht";
import { spieltagTag, tagDerAuswahl } from "@/lib/kacheln/fussball/spieltag";
import type { Partie } from "@/lib/kacheln/fussball/typen";
import { anzahl, Turnierbaum } from "@/lib/kacheln/pokal/baum";
import type { PokalDaten } from "@/lib/kacheln/pokal/typen";
import { datum, tageText } from "@/lib/zeit";

// Bis zu so vielen Partien steht die Runde ganz offen, darüber klappt jeder Tag einzeln auf (Mock vom 2026-12-29).
const GANZ_OFFEN = 8;

// Der Tag einer laufenden Partie, sonst der von Mein Team, sonst wie beim Spieltag.
function startTag(
  partien: Partie[],
  meinTeam: string[],
  jetzt: Date,
): string | null {
  const vorn =
    partien.find((partie) => partie.status === "laeuft") ??
    partien.find(
      ({ heim, gast }) =>
        meinTeam.includes(heim.id) || meinTeam.includes(gast.id),
    );
  return vorn ? spieltagTag(vorn) : tagDerAuswahl(partien, jetzt);
}

function Runde({ daten, jetzt }: { daten: PokalDaten; jetzt: Date }) {
  // Nur was angetippt wurde. Ohne Tipp folgt der offene Tag den laufenden Partien.
  const [getippt, setGetippt] = useState<Record<string, boolean>>({});
  const { partien, meinTeam } = daten;
  if (partien.length === 0) {
    return (
      <p className="px-[18px] pb-3.5 text-[13.5px] text-gedaempft">
        Noch nicht ausgelost
      </p>
    );
  }
  const klappbar = partien.length > GANZ_OFFEN;
  const start = startTag(partien, meinTeam, jetzt);
  return nachTagen(partien).map(({ tag, partien: amTag }) => {
    const name = datum(amTag[0].anstoss);
    const offen = !klappbar || (getippt[tag] ?? tag === start);
    return (
      <div key={tag} role="group" aria-label={name}>
        {klappbar ? (
          <button
            type="button"
            aria-expanded={offen}
            aria-label={`${name} ${anzahl(amTag.length)}`}
            onClick={() => setGetippt((alt) => ({ ...alt, [tag]: !offen }))}
            className="flex min-h-[50px] w-full cursor-pointer items-center justify-between border-t border-rand px-[18px] text-[14.5px] font-semibold hover:bg-white/[.03]"
          >
            {name}
            <span className="flex items-center gap-2.5 text-[13px] text-gedaempft">
              {anzahl(amTag.length)}
              <span
                aria-hidden
                className={`transition-transform ${offen ? "rotate-90" : ""}`}
              >
                ›
              </span>
            </span>
          </button>
        ) : (
          <div
            aria-hidden
            className="px-[18px] pt-3 pb-0.5 text-[11.5px] font-bold tracking-[.08em] text-gedaempft uppercase"
          >
            {name}
          </div>
        )}
        {offen &&
          amTag.map((partie) => (
            <PartieZeile key={partie.id} partie={partie} meinTeam={meinTeam} />
          ))}
      </div>
    );
  });
}

export function PokalAnsicht({
  daten,
  ebene = 4,
  jetzt = new Date(),
}: {
  daten: PokalDaten;
  ebene?: 3 | 4;
  jetzt?: Date;
}) {
  const als = ebene === 3 ? "h3" : "h4";
  const tage = daten.tage.length > 0 ? tageText(daten.tage) : "";
  return (
    <div className="flex flex-col gap-[22px]">
      <Flaeche>
        <KleineUeberschrift als={als}>Turnierbaum</KleineUeberschrift>
        <Turnierbaum daten={daten} />
      </Flaeche>
      <Flaeche>
        <KleineUeberschrift
          als={als}
          rechts={
            daten.partien.length > 0 && (
              <span className="whitespace-nowrap">
                {anzahl(daten.partien.length)}
              </span>
            )
          }
        >
          {[daten.titel, tage].filter(Boolean).join(" · ")}
        </KleineUeberschrift>
        <Runde daten={daten} jetzt={jetzt} />
      </Flaeche>
    </div>
  );
}
