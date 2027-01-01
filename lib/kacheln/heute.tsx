import type { Partie, TeamStand } from "@/lib/kacheln/fussball/typen";
import { Logo } from "@/lib/kacheln/fussball/ansicht";
import { mitMeinTeam } from "@/lib/kacheln/fussball/spieltag";
import { Flaeche, KleineUeberschrift } from "@/lib/kacheln/flaeche";
import { farbVariablen } from "@/lib/kacheln/kachel";
import type { Markiere } from "@/lib/kacheln/ki-news/gelesen-stand";
import type {
  Herkunft,
  LiveEintrag,
  Uebersicht,
} from "@/lib/kacheln/uebersicht";
import {
  alterText,
  folgetag,
  heute,
  istFrisch,
  tageText,
  uhrzeit,
} from "@/lib/zeit";

// „Heute“ im Aussehen H3 (ADR 0015, Mock `.livereihe`, `.held`, `.eintrag`, `.news`): oben die laufenden Ereignisse groß,
// darunter ruhige Listen. Weniger auf einmal: höchstens 4 Partien unter „Später und demnächst“ und 4 KI-News.
const DEMNAECHST = 4;
const MELDUNGEN = 4;
const ZULETZT_TAGE = 2;

type Waehle = (reiter: string, kachelId?: string) => void;

function Weiter({ text, onClick }: { text: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-[46px] w-full cursor-pointer items-center justify-between border-t border-rand px-[18px] text-[14px] font-semibold text-gedaempft hover:text-text"
    >
      {text}
      <span aria-hidden>›</span>
    </button>
  );
}

// Wann eine Partie ist, kurz: „heute“, „morgen“, „gestern“ oder „Di 8. Dezember“.
function tagText(iso: string, jetzt: Date): string {
  const tag = heute(new Date(iso));
  if (tag === heute(jetzt)) return "heute";
  if (tag === folgetag(heute(jetzt))) return "morgen";
  if (folgetag(tag) === heute(jetzt)) return "gestern";
  return tageText([tag]);
}

function HeldTeam({ team, mein }: { team: TeamStand; mein: boolean }) {
  return (
    <span
      className={`flex min-w-0 flex-col items-center gap-[7px] text-center text-[14.5px] font-semibold ${
        mein ? "text-akzent" : ""
      }`}
    >
      <Logo url={team.logo} gross />
      <span className="max-w-full truncate">{team.name}</span>
    </span>
  );
}

// Große Kachel einer laufenden Partie oder Session. Ein Tipp führt zum Wettbewerb im Reiter Sport.
function LiveKachel({
  eintrag,
  waehle,
}: {
  eintrag: LiveEintrag;
  waehle: Waehle;
}) {
  const kopf = (
    <KleineUeberschrift>
      <span
        aria-hidden
        style={farbVariablen(eintrag.aussehen)}
        className="size-2 rounded-[2px] bg-(--marke)"
      />
      {eintrag.titel} · live
    </KleineUeberschrift>
  );
  // Die Fläche trägt die Überschrift, ein Knopf über der ganzen Fläche führt zum Wettbewerb (gültiges HTML, Review von PR #103).
  return (
    <div className="relative w-[300px] shrink-0 snap-start min-[600px]:w-auto">
      <Flaeche className="h-full">
        {kopf}
        {"partie" in eintrag ? (
          <PartieGross partie={eintrag.partie} meinTeam={eintrag.meinTeam} />
        ) : (
          <div className="px-[18px] pt-0.5 pb-[18px]">
            <p className="mt-2.5 flex items-center gap-2.5 text-[30px] font-[420] tracking-[-0.01em]">
              <span aria-hidden className="size-2.5 rounded-full bg-akzent" />
              {`${eintrag.session} läuft`}
            </p>
            <p className="mt-1.5 text-[13px] text-gedaempft">
              {eintrag.rennen}
            </p>
          </div>
        )}
      </Flaeche>
      <button
        type="button"
        onClick={() => waehle(eintrag.reiter, eintrag.kachelId)}
        aria-label={`${eintrag.titel} öffnen: ${"partie" in eintrag ? `${eintrag.partie.heim.name} gegen ${eintrag.partie.gast.name}` : eintrag.session}`}
        className="absolute inset-0 cursor-pointer rounded-[20px] hover:bg-white/[.03]"
      />
    </div>
  );
}

function PartieGross({
  partie,
  meinTeam,
}: {
  partie: Partie;
  meinTeam: string[];
}) {
  const mein = mitMeinTeam(partie, meinTeam);
  return (
    <div
      data-testid={`partie-${partie.id}`}
      data-mein-team={mein || undefined}
      className="px-[18px] pt-0.5 pb-[18px]"
    >
      <div className="mt-2 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2.5">
        <HeldTeam team={partie.heim} mein={meinTeam.includes(partie.heim.id)} />
        <span className="text-[46px] leading-none font-[330] tracking-[.01em]">
          {partie.heim.tore ?? 0}:{partie.gast.tore ?? 0}
        </span>
        <HeldTeam team={partie.gast} mein={meinTeam.includes(partie.gast.id)} />
      </div>
      <p className="mt-1.5 flex items-center justify-center gap-1.5 text-[12.5px] font-[650] text-akzent">
        <span aria-hidden className="size-1.5 rounded-full bg-akzent" />
        {partie.minute ?? "läuft"}
      </p>
    </div>
  );
}

// Eine ruhige Zeile: Logo, Titel, kleine Zeile darunter, rechts etwas Großes und etwas Kleines.
function Eintrag({
  logo,
  titel,
  klein,
  rechtsGross,
  rechtsKlein,
  mein,
  onClick,
}: {
  logo?: string | null;
  titel: string;
  klein: string;
  rechtsGross: string;
  rechtsKlein?: string;
  mein?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-[54px] w-full cursor-pointer items-center gap-3 border-t border-rand px-[18px] py-3 text-left first-of-type:border-t-0 hover:bg-white/[.03]"
    >
      {logo !== undefined && <Logo url={logo} />}
      <span className="min-w-0 flex-1">
        <b
          className={`block truncate text-[15px] font-[650] ${mein ? "text-akzent" : ""}`}
        >
          {titel}
        </b>
        <small className="block truncate text-[12.5px] text-gedaempft">
          {klein}
        </small>
      </span>
      <span className="text-right text-[13px] whitespace-nowrap text-gedaempft">
        <b
          className={`block text-[20px] font-[450] ${mein ? "text-akzent" : "text-text"}`}
        >
          {rechtsGross}
        </b>
        {rechtsKlein}
      </span>
    </button>
  );
}

// Spielen zwei Teams von Mein Team gegeneinander, steht die Partie sonst doppelt (Review von PR #103).
function einmal() {
  const gesehen = new Set<string>();
  return ({ wettbewerb, partie }: { wettbewerb: Herkunft; partie: Partie }) => {
    const schluessel = `${wettbewerb.kachelId}-${partie.id}`;
    if (gesehen.has(schluessel)) return false;
    gesehen.add(schluessel);
    return true;
  };
}

// jetzt: dieselbe Uhrzeit wie beim Auswählen der neuen Meldungen, damit gezählte Meldungen auch das Etikett „Neu“ tragen.
export function Heute({
  uebersicht,
  jetzt,
  waehle,
  markiere,
}: {
  uebersicht: Uebersicht;
  jetzt: Date;
  waehle: Waehle;
  markiere: Markiere;
}) {
  const { live, meinTeam, neu, newsReiter, fehler } = uebersicht;
  const demnaechst = meinTeam
    .flatMap((team) =>
      team.wettbewerbe.flatMap((wettbewerb) =>
        wettbewerb.partie?.status === "vorher"
          ? [{ team, wettbewerb, partie: wettbewerb.partie }]
          : [],
      ),
    )
    .sort((a, b) => Date.parse(a.partie.anstoss) - Date.parse(b.partie.anstoss))
    .filter(einmal())
    .slice(0, DEMNAECHST);
  // Ergebnisse von Mein Team aus den letzten 2 Tagen, neueste zuerst (ADR 0015, Nachtrag 2026-11-30).
  const seit = jetzt.getTime() - ZULETZT_TAGE * 86_400_000;
  const zuletzt = meinTeam
    .flatMap((team) =>
      team.wettbewerbe.flatMap((wettbewerb) =>
        wettbewerb.letzte && Date.parse(wettbewerb.letzte.anstoss) >= seit
          ? [{ team, wettbewerb, partie: wettbewerb.letzte }]
          : [],
      ),
    )
    .sort((a, b) => Date.parse(b.partie.anstoss) - Date.parse(a.partie.anstoss))
    .filter(einmal())
    .slice(0, DEMNAECHST);
  const plaetze = meinTeam.flatMap((team) =>
    team.wettbewerbe.flatMap((wettbewerb) =>
      wettbewerb.platz ? [{ team, wettbewerb, platz: wettbewerb.platz }] : [],
    ),
  );
  const zuKachel = (herkunft: Herkunft) => () =>
    waehle(herkunft.reiter, herkunft.kachelId);

  return (
    <div className="flex flex-col gap-[22px] min-[600px]:gap-7">
      {fehler.length > 0 && (
        <Flaeche aria-label="Gerade nicht erreichbar">
          <KleineUeberschrift>Gerade nicht erreichbar</KleineUeberschrift>
          {fehler.map((herkunft) => (
            <Eintrag
              key={herkunft.kachelId}
              titel={herkunft.titel}
              klein="Letzter Stand im Wettbewerb, neuer Versuch in 1 Minute"
              rechtsGross="›"
              onClick={zuKachel(herkunft)}
            />
          ))}
        </Flaeche>
      )}

      {live.length > 0 && (
        <section
          aria-label="Jetzt live"
          className="-mx-3.5 flex snap-x gap-3.5 overflow-x-auto px-3.5 min-[600px]:mx-0 min-[600px]:grid min-[600px]:grid-cols-[repeat(auto-fit,minmax(280px,1fr))] min-[600px]:overflow-visible min-[600px]:px-0"
        >
          {live.map((eintrag) => (
            <LiveKachel
              key={
                "partie" in eintrag
                  ? eintrag.partie.id
                  : `${eintrag.kachelId}-${eintrag.session}`
              }
              eintrag={eintrag}
              waehle={waehle}
            />
          ))}
        </section>
      )}
      {live.length > 0 && (
        <button
          type="button"
          onClick={() => waehle(live[0].reiter)}
          className="-mt-2.5 self-start text-[14px] font-semibold text-gedaempft hover:text-text"
        >
          Alles im Reiter {live[0].reiter} ›
        </button>
      )}

      <div className="grid items-start gap-[22px] min-[900px]:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-[22px]">
          {demnaechst.length > 0 && (
            <Flaeche aria-label="Später und demnächst">
              <KleineUeberschrift>Später und demnächst</KleineUeberschrift>
              {demnaechst.map(({ team, wettbewerb, partie }) => (
                <Eintrag
                  key={`${wettbewerb.kachelId}-${partie.id}`}
                  logo={team.logo}
                  titel={`${partie.heim.name} – ${partie.gast.name}`}
                  klein={wettbewerb.titel}
                  rechtsGross={
                    partie.zeitOffen ? "offen" : uhrzeit(partie.anstoss)
                  }
                  rechtsKlein={tagText(partie.anstoss, jetzt)}
                  mein
                  onClick={zuKachel(wettbewerb)}
                />
              ))}
            </Flaeche>
          )}
          {zuletzt.length > 0 && (
            <Flaeche aria-label="Zuletzt">
              <KleineUeberschrift>Zuletzt</KleineUeberschrift>
              {zuletzt.map(({ team, wettbewerb, partie }) => (
                <Eintrag
                  key={`${wettbewerb.kachelId}-${partie.id}`}
                  logo={team.logo}
                  titel={`${partie.heim.name} ${partie.heim.tore ?? 0}:${partie.gast.tore ?? 0} ${partie.gast.name}`}
                  klein={wettbewerb.titel}
                  rechtsGross={partie.zusatz ?? "Ende"}
                  rechtsKlein={tagText(partie.anstoss, jetzt)}
                  onClick={zuKachel(wettbewerb)}
                />
              ))}
            </Flaeche>
          )}
          {plaetze.length > 0 && (
            <Flaeche aria-label="Mein Team">
              <KleineUeberschrift>Mein Team · Tabellen</KleineUeberschrift>
              {plaetze.map(({ team, wettbewerb, platz }) => (
                <Eintrag
                  key={`${team.art}-${team.id}-${wettbewerb.kachelId}`}
                  logo={team.logo}
                  titel={team.name}
                  klein={wettbewerb.titel}
                  rechtsGross={platz.text}
                  onClick={zuKachel(wettbewerb)}
                />
              ))}
            </Flaeche>
          )}
        </div>

        {newsReiter && (
          <Flaeche aria-label="Neu in den KI-News">
            <KleineUeberschrift
              rechts={
                neu.length > 0 && (
                  <span className="text-akzent">{`${neu.length} neu`}</span>
                )
              }
            >
              KI-News
            </KleineUeberschrift>
            {neu.length === 0 ? (
              <p className="px-[18px] pb-3 text-[14px] text-gedaempft">
                Gerade nichts Neues
              </p>
            ) : (
              neu
                .slice(0, MELDUNGEN)
                .map(({ absender, aussehen, meldung }, index) => (
                  <a
                    key={`${absender}-${meldung.link}`}
                    href={meldung.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(ereignis) => {
                      // Der erste Klick entfernt den Eintrag, der zweite eines Doppelklicks träfe die nachgerückte Meldung.
                      if (ereignis.detail > 1) ereignis.preventDefault();
                      else markiere(meldung.link, true);
                    }}
                    style={farbVariablen(aussehen)}
                    className={`block px-[18px] py-[13px] hover:bg-white/[.03] ${index > 0 ? "border-t border-rand" : ""}`}
                  >
                    <span className="flex items-center gap-[7px] text-[12px] font-bold text-gedaempft">
                      <span
                        aria-hidden
                        className="size-2 rounded-[2px] bg-(--marke)"
                      />
                      {absender}
                    </span>
                    {index === 0 ? (
                      <h4 className="my-[3px] text-[15.5px] leading-[1.3] font-[620]">
                        {meldung.titel}
                      </h4>
                    ) : (
                      <span className="my-[3px] block text-[15.5px] leading-[1.3] font-[620]">
                        {meldung.titel}
                      </span>
                    )}
                    <span className="text-[12.5px] text-gedaempft">
                      {istFrisch(meldung.zeit, jetzt, meldung.nurDatum) && (
                        <span className="font-[650] text-akzent">Neu · </span>
                      )}
                      {alterText(meldung.zeit, jetzt, meldung.nurDatum)}
                    </span>
                  </a>
                ))
            )}
            <Weiter
              text={`Alle Meldungen im Reiter ${newsReiter}`}
              onClick={() => waehle(newsReiter)}
            />
          </Flaeche>
        )}
      </div>
    </div>
  );
}
