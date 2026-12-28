import { useId, useState } from "react";
import { FLAECHE } from "@/lib/kacheln/flaeche";
import { farbVariablen } from "@/lib/kacheln/kachel";
import type { AbsenderStand } from "@/lib/kacheln/ki-news/laden";
import type { Meldung } from "@/lib/kacheln/ki-news/feed";
import type { Markiere } from "@/lib/kacheln/ki-news/gelesen-stand";
import type { KiNewsDaten } from "@/lib/kacheln/typen";
import { alterText, istFrisch } from "@/lib/zeit";

// Schlagzeile (erste Meldung eines Absenders), sonst eine weitere Meldung. gross: die Schlagzeile der großen Karte.
type Rolle = "schlagzeile" | "gross" | "weitere";

const TITEL: Record<Rolle, string> = {
  gross:
    "block max-w-[22ch] pt-1 pb-1.5 text-2xl leading-[1.14] font-[760] tracking-[-0.022em] @[600px]:text-[28px]",
  schlagzeile:
    "block pb-1.5 text-xl leading-[1.24] font-[720] tracking-[-0.012em]",
  weitere: "block pb-1 text-[15px] leading-[1.32] font-semibold",
};

// Rechts neben dem Titel, gelesen mit Häkchen (ADR 0017, Mock vom 2026-12-28, Variante A).
function GelesenKreis({
  meldung,
  markiere,
}: {
  meldung: Meldung;
  markiere: Markiere;
}) {
  const gelesen = meldung.gelesen ?? false;
  return (
    <button
      type="button"
      aria-pressed={gelesen}
      aria-label={`Gelesen: ${meldung.titel}`}
      title={gelesen ? "Als ungelesen markieren" : "Als gelesen markieren"}
      onClick={() => markiere(meldung.link, !gelesen)}
      className="group/kreis -mr-[11px] grid size-11 shrink-0 cursor-pointer place-items-center"
    >
      <span
        aria-hidden
        className={`grid size-[22px] place-items-center rounded-full border-[1.5px] text-gedaempft ${
          gelesen
            ? "border-transparent bg-knopf"
            : "border-grenze group-hover/kreis:border-text"
        }`}
      >
        <svg
          viewBox="0 0 12 12"
          className={`size-3 ${gelesen ? "" : "opacity-0 group-hover/kreis:opacity-60"}`}
        >
          <path
            d="M2.5 6.3 5 8.8 9.5 3.6"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
    </button>
  );
}

// Titel, darunter „Neu“ und das Alter (Mock G), rechts der Kreis zum Abhaken. Gelesenes ist blasser und nicht mehr „Neu“.
function MeldungsKopf({
  meldung,
  jetzt,
  rolle,
  markiere,
}: {
  meldung: Meldung;
  jetzt: Date;
  rolle: Rolle;
  markiere: Markiere;
}) {
  const Titel = rolle === "weitere" ? "span" : "h4";
  return (
    <div className="flex items-start gap-1.5">
      <a
        href={meldung.link}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => {
          if (!meldung.gelesen) markiere(meldung.link, true);
        }}
        className={`group block min-w-0 flex-1 ${rolle === "weitere" ? "pt-2.5 pb-1" : "pt-2.5 pb-1.5"}`}
      >
        <Titel
          className={`${TITEL[rolle]} ${meldung.gelesen ? "font-[480]! text-gedaempft" : ""} decoration-rauch underline-offset-3 group-hover:underline`}
        >
          {meldung.titel}
        </Titel>
        <span className="flex items-center gap-[7px] text-[12.5px] text-gedaempft">
          {!meldung.gelesen &&
            istFrisch(meldung.zeit, jetzt, meldung.nurDatum) && (
              <span className="inline-flex items-center gap-1.5 font-[650] text-akzent">
                <span
                  aria-hidden
                  className="size-[7px] rounded-full bg-akzent"
                />
                Neu
              </span>
            )}
          {alterText(meldung.zeit, jetzt, meldung.nurDatum)}
        </span>
      </a>
      <GelesenKreis meldung={meldung} markiere={markiere} />
    </div>
  );
}

function MeldungsZeile({
  meldung,
  rolle,
  markiere,
}: {
  meldung: Meldung;
  rolle: Rolle;
  markiere: Markiere;
}) {
  // Ein Zeitpunkt für Punkt und Text, damit beide an der Grenze von 24 Std. zusammenpassen.
  const jetzt = new Date();
  const Zeile = meldung.zusammenfassung
    ? ZeileMitZusammenfassung
    : MeldungsKopf;
  return (
    <Zeile meldung={meldung} jetzt={jetzt} rolle={rolle} markiere={markiere} />
  );
}

// Mock vom 2026-11-15, Aussehen nach Mock G vom 2026-11-17: Der Titel öffnet das Original, „Zusammenfassung“ klappt nur auf.
// Die Zusammenfassung ist KI-generiert und reiner Text, React zeigt darin enthaltenes HTML als Zeichen (ADR 0010).
function ZeileMitZusammenfassung({
  meldung,
  jetzt,
  rolle,
  markiere,
}: {
  meldung: Meldung;
  jetzt: Date;
  rolle: Rolle;
  markiere: Markiere;
}) {
  const [offen, setOffen] = useState(false);
  const kastenId = useId();
  const alsGelesen = () => {
    if (!meldung.gelesen) markiere(meldung.link, true);
  };
  return (
    <div>
      <MeldungsKopf
        meldung={meldung}
        jetzt={jetzt}
        rolle={rolle}
        markiere={markiere}
      />
      <button
        type="button"
        aria-expanded={offen}
        aria-controls={kastenId}
        aria-label={`KI-Zusammenfassung ${offen ? "zuklappen" : "aufklappen"}`}
        onClick={() => {
          setOffen(!offen);
          if (!offen) alsGelesen();
        }}
        className="-mt-1 inline-flex min-h-11 cursor-pointer items-center gap-1 text-[13px] font-semibold text-info"
      >
        Zusammenfassung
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
      {/* Immer im DOM, damit aria-controls auch zugeklappt auf ein Element zeigt (Review von PR #61). */}
      <div
        id={kastenId}
        hidden={!offen}
        className="mt-0.5 mb-2.5 max-w-[66ch] rounded-xl bg-flaeche px-3.5 py-3 text-[14.5px] leading-[1.55] text-lesetext"
      >
        <span className="mb-1.5 inline-block rounded-md bg-info/12 px-[7px] py-px text-[11.5px] font-[650] text-info">
          KI-generiert
        </span>
        <br />
        {meldung.zusammenfassung}
        <br />
        <a
          href={meldung.link}
          target="_blank"
          rel="noopener noreferrer"
          onClick={alsGelesen}
          className="inline-flex min-h-11 items-center font-semibold text-text underline decoration-rauch underline-offset-3"
        >
          Zum Artikel ↗
        </a>
      </div>
    </div>
  );
}

// Aussehen H3 (ADR 0015): eine ruhige Fläche je Absender, Name klein in Großbuchstaben mit Farbpunkt, der neueste ist groß
// (ganze Breite, Schlagzeile groß, weitere Meldungen daneben).
function AbsenderKarte({
  absender,
  gross,
  markiere,
}: {
  absender: AbsenderStand;
  gross: boolean;
  markiere: Markiere;
}) {
  const [erste, ...weitere] = absender.meldungen;
  return (
    <section
      aria-label={absender.name}
      data-gross={gross || undefined}
      style={farbVariablen(absender.aussehen)}
      className={`${FLAECHE} flex flex-col px-[18px] pt-3.5 pb-1.5 ${
        gross ? "@[640px]:col-span-full @[600px]:px-[22px] @[600px]:pt-5" : ""
      }`}
    >
      <h3 className="flex items-center gap-2 text-[11.5px] font-bold tracking-[.08em] text-gedaempft uppercase">
        <span
          aria-hidden
          className="size-2 shrink-0 rounded-[2px] bg-(--marke)"
        />
        {absender.name}
      </h3>
      <div
        className={
          gross
            ? "@[900px]:grid @[900px]:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] @[900px]:gap-x-7"
            : undefined
        }
      >
        <MeldungsZeile
          meldung={erste}
          rolle={gross ? "gross" : "schlagzeile"}
          markiere={markiere}
        />
        {weitere.length > 0 && (
          <div
            className={`mt-2 [&>*]:border-t [&>*]:border-rand ${
              gross ? "@[900px]:mt-1 @[900px]:[&>*:first-child]:border-t-0" : ""
            }`}
          >
            {weitere.map((meldung) => (
              <MeldungsZeile
                key={meldung.link}
                meldung={meldung}
                rolle="weitere"
                markiere={markiere}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function RuhigeZeile({ absender }: { absender: AbsenderStand }) {
  return (
    <div className="col-span-full flex flex-wrap items-center gap-x-3.5 gap-y-1 rounded-[20px] border border-rand px-[18px] py-3 text-sm text-gedaempft">
      <span className="text-[14px] font-[650]">{absender.name}</span>
      {!absender.erreichbar ? (
        <span className="text-fehler">nicht erreichbar</span>
      ) : absender.letzteMeldung ? (
        <span>{`zuletzt ${alterText(absender.letzteMeldung)}`}</span>
      ) : (
        <span>noch keine Meldung</span>
      )}
    </div>
  );
}

export function KiNewsAnsicht({
  daten,
  markiere,
}: {
  daten: KiNewsDaten;
  markiere: Markiere;
}) {
  const aktiv = daten.absender.filter((a) => a.meldungen.length > 0);
  const ruhig = daten.absender.filter((a) => a.meldungen.length === 0);

  // Die Absender kommen nach ihrer neuesten Meldung sortiert, der erste ist also der mit der neuesten Meldung.
  return (
    // Container ist das umschließende Element: Eine Container-Abfrage prüft nur Vorfahren, nie das Element selbst.
    <div className="@container">
      <div className="grid items-start gap-[22px] @[640px]:grid-cols-2">
        {aktiv.map((absender, index) => (
          <AbsenderKarte
            key={absender.name}
            absender={absender}
            gross={index === 0}
            markiere={markiere}
          />
        ))}
        {ruhig.map((absender) => (
          <RuhigeZeile key={absender.name} absender={absender} />
        ))}
      </div>
    </div>
  );
}
