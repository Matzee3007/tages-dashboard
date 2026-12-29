import { useId, useState, type ReactNode } from "react";
import type { Zone } from "@/lib/einstellungen";
import type {
  FussballDaten,
  Partie,
  TabellenZeile,
  TeamStand,
} from "@/lib/kacheln/fussball/typen";
import {
  kurzerAusschnitt,
  spieltagTag,
  tagDerAuswahl,
} from "@/lib/kacheln/fussball/spieltag";
import { Flaeche, KleineUeberschrift } from "@/lib/kacheln/flaeche";
import { datum, tageText, uhrzeit } from "@/lib/zeit";

export const MEIN_TEAM_GRUND = "bg-akzent/10";

// Direkt von ESPN, ohne next/image (Projektvision: Logos lädt der Browser beim Anbieter). Fehlt das Bild, bleibt der Platz.
export function Logo({
  url,
  gross = false,
}: {
  url: string | null;
  gross?: boolean;
}) {
  const groesse = gross ? "size-10" : "size-5";
  if (!url) return <span aria-hidden className={`${groesse} shrink-0`} />;
  // Für dunklen Grund, sonst sind z. B. Tottenham und Swansea kaum zu sehen. Nicht jedes Team hat eines, dann das normale.
  const dunkel = url.replace("/soccer/500/", "/soccer/500-dark/");
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={dunkel}
      alt=""
      width={gross ? 40 : 20}
      height={gross ? 40 : 20}
      loading="lazy"
      className={`${groesse} shrink-0 object-contain`}
      onError={(ereignis) => {
        const bild = ereignis.currentTarget;
        if (bild.src === url || dunkel === url)
          bild.style.visibility = "hidden";
        else bild.src = url;
      }}
    />
  );
}

// heim: Name vor dem Logo, rechtsbündig zum Feld hin (Mock G).
export function Team({
  team,
  mein,
  heim = false,
}: {
  team: TeamStand;
  mein: boolean;
  heim?: boolean;
}) {
  return (
    <span
      className={`flex min-w-0 items-center gap-2 ${heim ? "flex-row-reverse text-right" : ""}`}
    >
      <Logo url={team.logo} />
      <span className={`truncate ${mein ? "font-[720] text-akzent" : ""}`}>
        {team.name}
      </span>
    </span>
  );
}

function Feld({
  partie,
  tore,
}: {
  partie: Partie;
  // Hat die Partie Tore, ist das Feld ein Knopf, der die Torschützen aufklappt (ADR 0015).
  tore?: { offen: boolean; umschalten: () => void };
}) {
  const live = partie.status === "laeuft";
  const text =
    partie.status === "abgesagt"
      ? "abgesagt"
      : partie.heim.tore === null
        ? partie.zeitOffen
          ? "offen"
          : uhrzeit(partie.anstoss)
        : `${partie.heim.tore} – ${partie.gast.tore}`;
  const art =
    partie.status === "abgesagt"
      ? "text-[11.5px] font-semibold text-gedaempft"
      : partie.heim.tore === null
        ? "text-[19px] font-[450]"
        : live
          ? "text-[26px] font-[450] tracking-[.02em] text-akzent"
          : "text-[26px] font-[450] tracking-[.02em]";
  const form = `grid min-w-[54px] place-items-center leading-[1.05] whitespace-nowrap ${art}`;
  if (tore) {
    return (
      <button
        type="button"
        data-testid="feld"
        onClick={tore.umschalten}
        aria-expanded={tore.offen}
        aria-label={`${text}, Torschützen ${tore.offen ? "ausblenden" : "zeigen"}`}
        className={`${form} cursor-pointer`}
      >
        {text}
      </button>
    );
  }
  return (
    <span data-testid="feld" className={form}>
      {text}
    </span>
  );
}

function ToreListe({
  partie,
  seite,
}: {
  partie: Partie;
  seite: "heim" | "gast";
}) {
  return (
    <ul
      data-seite={seite}
      className={`mt-1 min-w-0 text-[11.5px] leading-[1.45] text-rauch ${
        seite === "heim" ? "col-start-1 text-right" : "col-start-3"
      }`}
    >
      {partie.tore
        .filter((tor) => tor.seite === seite)
        .map((tor, index) => (
          <li key={index} className="truncate">
            {tor.text}
          </li>
        ))}
    </ul>
  );
}

// Variante A aus dem Mock vom 2026-11-17: Knopf mittig unter dem Ergebnis, der Kasten klappt über die ganze Breite auf.
// Der Bericht ist KI-generiert und reiner Text, React zeigt darin enthaltenes HTML als Zeichen (ADR 0013).
function Spielbericht({ bericht }: { bericht: string }) {
  const [offen, setOffen] = useState(false);
  const kastenId = useId();
  return (
    <>
      <button
        type="button"
        aria-expanded={offen}
        aria-controls={kastenId}
        aria-label={`KI-Spielbericht ${offen ? "zuklappen" : "aufklappen"}`}
        onClick={() => setOffen(!offen)}
        className="col-span-3 col-start-1 -mb-2.5 inline-flex min-h-11 cursor-pointer items-center gap-1 justify-self-center px-2.5 text-[13px] font-semibold text-info"
      >
        Bericht
        <svg
          aria-hidden
          viewBox="0 0 12 12"
          className={`size-3 transition-transform ${offen ? "rotate-180" : ""}`}
        >
          <path
            d="M3 4.5 6 7.5 9 4.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
      {/* Immer im DOM, damit aria-controls auch zugeklappt auf ein Element zeigt (wie bei den KI-News). */}
      <div
        id={kastenId}
        hidden={!offen}
        className="col-span-3 mt-1.5 mb-1 max-w-[66ch] rounded-xl bg-flaeche px-3.5 py-3 text-[14.5px] leading-[1.55] font-normal text-lesetext"
      >
        <span className="mb-1.5 inline-block rounded-md bg-info/12 px-[7px] py-px text-[11.5px] font-[650] text-info">
          KI-generiert
        </span>
        <br />
        {bericht}
      </div>
    </>
  );
}

// Symmetrisch um das Feld mit Ergebnis oder Anstoß, Torschützen unter ihrem Team (Mock G).
export function PartieZeile({
  partie,
  meinTeam,
}: {
  partie: Partie;
  meinTeam: string[];
}) {
  const mein =
    meinTeam.includes(partie.heim.id) || meinTeam.includes(partie.gast.id);
  const live = partie.status === "laeuft";
  const [toreOffen, setToreOffen] = useState(false);
  const mitToren = partie.tore.length > 0;
  return (
    <div
      data-testid={`partie-${partie.id}`}
      data-mein-team={mein || undefined}
      className={`grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-x-4 border-t border-rand px-[18px] py-3.5 text-[15px] font-semibold [[aria-hidden]+&]:border-t-0 ${
        mein ? MEIN_TEAM_GRUND : ""
      }`}
    >
      <Team team={partie.heim} mein={meinTeam.includes(partie.heim.id)} heim />
      <span className="flex min-w-[90px] flex-col items-center">
        <Feld
          partie={partie}
          tore={
            mitToren
              ? { offen: toreOffen, umschalten: () => setToreOffen((o) => !o) }
              : undefined
          }
        />
        <span
          className={`mt-0.5 flex items-center gap-1.5 text-[12px] font-semibold ${
            live ? "text-akzent" : "text-gedaempft"
          }`}
        >
          {live ? (
            <>
              <span aria-label="live" role="img" className="text-[8px]">
                ●
              </span>
              {partie.minute ?? ""}
            </>
          ) : partie.status === "vorbei" ? (
            (partie.zusatz ?? "Ende")
          ) : null}
        </span>
      </span>
      <Team team={partie.gast} mein={meinTeam.includes(partie.gast.id)} />
      {mitToren && toreOffen && (
        <>
          <ToreListe partie={partie} seite="heim" />
          <ToreListe partie={partie} seite="gast" />
        </>
      )}
      {partie.bericht && <Spielbericht bericht={partie.bericht} />}
    </div>
  );
}

// Aufeinanderfolgende Partien desselben deutschen Tages unter einer Tageszeile, Schlüssel wie beim Sortieren.
export function nachTagen(
  partien: Partie[],
): { tag: string; partien: Partie[] }[] {
  const tage: { tag: string; partien: Partie[] }[] = [];
  for (const partie of partien) {
    const tag = spieltagTag(partie);
    const letzter = tage.at(-1);
    if (letzter?.tag === tag) letzter.partien.push(partie);
    else tage.push({ tag, partien: [partie] });
  }
  return tage;
}

export function zoneVon(zonen: Zone[], platz: number): Zone | undefined {
  return zonen.find((zone) => platz >= zone.von && platz <= zone.bis);
}

// Eine Linie trennt zwei Zonen, nur wenn die nächste Zeile direkt folgt (keine Lücke). Höher statt genau +1: Bei gleichem
// Platz (4, 4, 6) steht sie unter dem letzten der beiden.
function grenzeNach(
  zonen: Zone[],
  zeile: TabellenZeile,
  naechste: TabellenZeile | null | undefined,
): boolean {
  return (
    !!naechste &&
    naechste.platz > zeile.platz &&
    zoneVon(zonen, zeile.platz) !== zoneVon(zonen, naechste.platz)
  );
}

export function Legende({ zonen }: { zonen: Zone[] }) {
  if (zonen.length === 0) return null;
  return (
    <ul
      aria-label="Zonen"
      className="mt-2.5 flex flex-wrap gap-x-3.5 gap-y-0.5 text-[11.5px] text-gedaempft"
    >
      {zonen.map((zone) => (
        <li
          key={`${zone.von}-${zone.bis}`}
          className="inline-flex items-center gap-1.5"
        >
          <span
            aria-hidden
            className="size-2 rounded-[2px]"
            style={{ background: zone.farbe }}
          />
          {zone.name}
        </li>
      ))}
    </ul>
  );
}

function TabellenZeilen({
  zeile,
  meinTeam,
  zone,
  linie,
}: {
  zeile: TabellenZeile | null;
  meinTeam: string[];
  zone: Zone | undefined;
  linie: boolean;
}) {
  if (!zeile) {
    return (
      <tr>
        <td
          colSpan={5}
          className="h-4 text-center text-xs tracking-[.3em] text-rauch"
        >
          ···
        </td>
      </tr>
    );
  }
  const mein = meinTeam.includes(zeile.id);
  const zelle = `h-8 py-[3px] ${mein ? MEIN_TEAM_GRUND : ""} ${
    linie ? "border-b border-b-grenze" : ""
  }`;
  return (
    <tr
      data-mein-team={mein || undefined}
      data-zone={zone?.name}
      data-linie={linie || undefined}
    >
      <td className={`${zelle} w-9 text-[12.5px] font-semibold text-gedaempft`}>
        <span className="flex items-center gap-[9px]">
          <span
            aria-hidden
            className="h-[18px] w-[3px] rounded-[2px]"
            style={{ background: zone?.farbe ?? "transparent" }}
          />
          {zeile.platz}
        </span>
      </td>
      <td className={`${zelle} max-w-0`}>
        <Team team={{ ...zeile, tore: null }} mein={mein} />
      </td>
      <td className={`${zelle} w-[34px] text-right text-gedaempft`}>
        {zeile.spiele}
      </td>
      <td className={`${zelle} w-[34px] text-right text-gedaempft`}>
        {zeile.differenz > 0 ? `+${zeile.differenz}` : zeile.differenz}
      </td>
      <td className={`${zelle} w-9 pr-1 text-right font-[720]`}>
        {zeile.punkte}
      </td>
    </tr>
  );
}

// „Ganzer Spieltag (14) ›“: klappt auf, was im Detail zunächst fehlt (ADR 0015).
export function AufklappKnopf({
  text,
  offen,
  umschalten,
}: {
  text: string;
  offen: boolean;
  umschalten: () => void;
}) {
  return (
    <button
      type="button"
      onClick={umschalten}
      aria-expanded={offen}
      className="flex min-h-[46px] w-full cursor-pointer items-center justify-between border-t border-rand px-[18px] text-[14px] font-semibold text-gedaempft hover:text-text"
    >
      {offen ? "Weniger" : text}
      <span aria-hidden>{offen ? "‹" : "›"}</span>
    </button>
  );
}

// Partien nach Tag. Zunächst nur der Tag aus tagDerAuswahl, der Rest hinter „Ganzer Spieltag (n) ›“ (ADR 0015).
export function TageListe({
  partien,
  meinTeam,
  jetzt,
  ganzText,
  vorne,
}: {
  partien: Partie[];
  meinTeam: string[];
  jetzt: Date;
  ganzText: string;
  vorne?: ReactNode;
}) {
  const [ganz, setGanz] = useState(false);
  const tag = tagDerAuswahl(partien, jetzt);
  const alle = nachTagen(partien);
  const sichtbar = ganz ? alle : alle.filter((gruppe) => gruppe.tag === tag);
  return (
    <>
      {vorne}
      {sichtbar.map(({ tag: einer, partien: amTag }) => (
        <div key={einer} role="group" aria-label={datum(amTag[0].anstoss)}>
          <div
            aria-hidden
            className="px-[18px] pt-3 pb-0.5 text-[11.5px] font-bold tracking-[.08em] text-gedaempft uppercase"
          >
            {datum(amTag[0].anstoss)}
          </div>
          {amTag.map((partie) => (
            <PartieZeile key={partie.id} partie={partie} meinTeam={meinTeam} />
          ))}
        </div>
      ))}
      {alle.length > 1 && (
        <AufklappKnopf
          text={`${ganzText} (${partien.length})`}
          offen={ganz}
          umschalten={() => setGanz((g) => !g)}
        />
      )}
    </>
  );
}

const TABELLE_KURZ = 4;

export function FussballAnsicht({
  daten,
  ebene = 4,
  jetzt = new Date(),
}: {
  daten: FussballDaten;
  ebene?: 3 | 4;
  jetzt?: Date;
}) {
  const [ganzeTabelle, setGanzeTabelle] = useState(false);
  const tage = daten.tage.length > 0 ? tageText(daten.tage) : "";
  const ueberschrift = [daten.titel, tage].filter(Boolean).join(" · ");
  const als = ebene === 3 ? "h3" : "h4";
  const gezeigt =
    daten.tabelle &&
    (ganzeTabelle
      ? daten.tabelle
      : kurzerAusschnitt(daten.tabelle, daten.meinTeam, TABELLE_KURZ));
  // Aussehen H3 (ADR 0015): eigene Flächen für Spieltag und Tabelle, am breiten Detail nebeneinander.
  return (
    <div className="grid items-start gap-[22px] @[760px]:grid-cols-2">
      <Flaeche>
        <KleineUeberschrift als={als}>
          {ueberschrift || "Spieltag"}
        </KleineUeberschrift>
        <TageListe
          partien={daten.partien}
          meinTeam={daten.meinTeam}
          jetzt={jetzt}
          ganzText="Ganzer Spieltag"
        />
      </Flaeche>
      <Flaeche>
        <KleineUeberschrift als={als}>Tabelle</KleineUeberschrift>
        {daten.tabelle === null || gezeigt === null ? (
          <p className="px-[18px] pb-3.5 text-[13.5px] text-gedaempft">
            Tabelle gerade nicht erreichbar
          </p>
        ) : (
          <>
            <div className="px-[18px] pt-1 pb-2.5">
              <table className="w-full border-collapse text-[14px]">
                <thead>
                  <tr className="text-[11.5px] text-rauch">
                    <th className="pb-1 text-left font-medium">#</th>
                    <th className="pb-1 text-left font-medium">Team</th>
                    <th className="pb-1 text-right font-medium">Sp</th>
                    <th className="pb-1 text-right font-medium">+/−</th>
                    <th className="pb-1 text-right font-medium">Pkt</th>
                  </tr>
                </thead>
                <tbody>
                  {gezeigt.map((zeile, index) => (
                    <TabellenZeilen
                      key={zeile?.id ?? `luecke-${index}`}
                      zeile={zeile}
                      meinTeam={daten.meinTeam}
                      zone={
                        zeile ? zoneVon(daten.zonen, zeile.platz) : undefined
                      }
                      linie={
                        !!zeile &&
                        grenzeNach(daten.zonen, zeile, gezeigt[index + 1])
                      }
                    />
                  ))}
                </tbody>
              </table>
              <Legende
                zonen={daten.zonen.filter((zone) =>
                  gezeigt.some(
                    (zeile) => zeile && zoneVon([zone], zeile.platz),
                  ),
                )}
              />
            </div>
            {daten.tabelle.length > TABELLE_KURZ && (
              <AufklappKnopf
                text="Mehr Plätze"
                offen={ganzeTabelle}
                umschalten={() => setGanzeTabelle((g) => !g)}
              />
            )}
          </>
        )}
      </Flaeche>
    </div>
  );
}
