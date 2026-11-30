import type { ReactNode } from "react";

// Die Fläche aus Aussehen H3 (ADR 0015): leicht durchscheinend, weiche Ecken, feiner Rand, Unschärfe dahinter.
export const FLAECHE =
  "min-w-0 overflow-hidden rounded-[20px] border border-rand bg-karte backdrop-blur-[20px]";

export function Flaeche({
  children,
  className = "",
  ...rest
}: {
  children: ReactNode;
  className?: string;
} & React.HTMLAttributes<HTMLElement>) {
  return (
    <section className={`${FLAECHE} ${className}`} {...rest}>
      {children}
    </section>
  );
}

// Kleine Überschrift in Großbuchstaben (Mock `.kap`), rechts optional ein Zusatz.
export function KleineUeberschrift({
  children,
  rechts,
  als: Element = "h3",
}: {
  children: ReactNode;
  rechts?: ReactNode;
  // Ebene der Überschrift: eine unter dem Titel der Kachel (wie bisher die Abschnitte).
  als?: "h3" | "h4";
}) {
  return (
    <Element className="flex items-center gap-2 px-[18px] pt-3.5 pb-1 text-[11.5px] font-bold tracking-[.08em] text-gedaempft uppercase">
      {children}
      {rechts && (
        <span className="ml-auto font-semibold tracking-normal normal-case">
          {rechts}
        </span>
      )}
    </Element>
  );
}
