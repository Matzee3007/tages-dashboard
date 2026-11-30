"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { farbVariablen } from "@/lib/kacheln/kachel";
import { kurzzeile, startWettbewerb } from "@/lib/kacheln/kurzzeile";
import type { KachelAnzeige } from "@/lib/kacheln/typen";

// Ab 900 px stehen Liste und Detail nebeneinander, darunter erst die Liste, dann das Detail (ADR 0015).
const BREIT = "(min-width: 900px)";

function abonniere(melde: () => void) {
  const abfrage = window.matchMedia?.(BREIT);
  abfrage?.addEventListener("change", melde);
  return () => abfrage?.removeEventListener("change", melde);
}

// Ohne matchMedia (Vorab-Rendern, ältere Umgebungen) gilt die schmale Ansicht.
function useBreit(): boolean {
  return useSyncExternalStore(
    abonniere,
    () => window.matchMedia?.(BREIT).matches ?? false,
    () => false,
  );
}

function Liste({
  kacheln,
  aktiv,
  waehle,
}: {
  kacheln: KachelAnzeige[];
  aktiv: string | null;
  waehle: (id: string) => void;
}) {
  return (
    <nav aria-label="Wettbewerbe" className="flex flex-col gap-0.5">
      {kacheln.map((kachel) => {
        const zeile = kurzzeile(kachel);
        const an = kachel.id === aktiv;
        return (
          <button
            key={kachel.id}
            type="button"
            onClick={() => waehle(kachel.id)}
            aria-current={an || undefined}
            style={farbVariablen(kachel.aussehen)}
            className={`flex min-h-[62px] w-full cursor-pointer items-center gap-3 rounded-[14px] px-3.5 py-3 text-left ${
              an ? "bg-knopf" : "hover:bg-white/5"
            }`}
          >
            <span
              aria-hidden
              className="grid size-9 shrink-0 place-items-center rounded-[11px] bg-(--marke) text-[12px] font-[800] text-white"
            >
              {kachel.aussehen.kuerzel}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15.5px] font-[680]">
                {kachel.titel}
              </span>
              {zeile && (
                <span
                  className={`flex items-center gap-1.5 truncate text-[12.5px] ${
                    zeile.live ? "font-semibold text-akzent" : "text-gedaempft"
                  }`}
                >
                  {zeile.live && (
                    <span
                      aria-hidden
                      className="size-1.5 rounded-full bg-akzent"
                    />
                  )}
                  <span className="truncate">{zeile.text}</span>
                </span>
              )}
            </span>
            <span aria-hidden className="text-rauch">
              ›
            </span>
          </button>
        );
      })}
    </nav>
  );
}

// Reiter einer Gruppe (z. B. Sport): links die Liste der Wettbewerbe, rechts einer im Detail (ADR 0015).
export function Sport({
  name,
  kacheln,
  gewaehlt,
  offen,
  waehle,
  zurueck,
  jetzt,
  detail,
}: {
  name: string;
  kacheln: KachelAnzeige[];
  gewaehlt: string | null;
  offen: boolean;
  // oeffnen: nur in der schmalen Ansicht, sonst öffnete ein schmaler werdendes Fenster das Detail statt der Liste.
  waehle: (id: string, oeffnen: boolean) => void;
  zurueck: () => void;
  jetzt: Date;
  detail: (kachel: KachelAnzeige) => ReactNode;
}) {
  const breit = useBreit();
  const aktiv =
    kacheln.find((kachel) => kachel.id === gewaehlt) ??
    kacheln.find((kachel) => kachel.id === startWettbewerb(kacheln, jetzt));
  const liste = (
    <Liste
      kacheln={kacheln}
      aktiv={aktiv?.id ?? null}
      waehle={(id) => waehle(id, !breit)}
    />
  );

  if (breit) {
    return (
      <section
        aria-label={name}
        className="grid grid-cols-[340px_minmax(0,1fr)] items-start gap-[22px]"
      >
        {liste}
        <div className="min-w-0">{aktiv && detail(aktiv)}</div>
      </section>
    );
  }
  return (
    <section aria-label={name} className="flex flex-col gap-3">
      {offen && aktiv ? (
        <>
          <button
            type="button"
            onClick={zurueck}
            className="min-h-11 self-start cursor-pointer text-[15px] font-semibold text-info"
          >
            ‹ {name}
          </button>
          {detail(aktiv)}
        </>
      ) : (
        liste
      )}
    </section>
  );
}
