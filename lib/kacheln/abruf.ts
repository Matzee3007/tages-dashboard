import type { DashboardAntwort } from "@/lib/kacheln/typen";

// Nicht router.refresh(): Next.js lädt dabei bei Netzfehler oder Status 500 die ganze Seite neu (ADR 0004).
// frisch: id der Kachel, deren Speicher der Server vorher leert (Knopf ↻).
export async function holeDashboard(
  frisch?: string,
): Promise<DashboardAntwort | "abgemeldet" | null> {
  try {
    const antwort = await fetch(
      frisch
        ? `/api/kacheln?frisch=${encodeURIComponent(frisch)}`
        : "/api/kacheln",
      {
        method: frisch ? "POST" : "GET",
        cache: "no-store",
        signal: AbortSignal.timeout(20_000),
      },
    );
    // Nur 401 heißt abgemeldet. 503 meldet der Proxy bei einem kurzen Ausfall von Supabase.
    if (antwort.status === 401) return "abgemeldet";
    if (!antwort.ok) return null;
    const daten = (await antwort.json()) as DashboardAntwort;
    // Eine lange offene App kann nach einem Deploy auf eine neue Form der Antwort treffen.
    return Array.isArray(daten?.kacheln) ? daten : null;
  } catch {
    return null;
  }
}

// keepalive: Die Anfrage läuft weiter, auch wenn das iPhone gleich zum Artikel wechselt. false heißt: nicht gespeichert.
export async function merkeGelesen(
  link: string,
  gelesen: boolean,
): Promise<boolean> {
  try {
    const antwort = await fetch("/api/gelesen", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ link, gelesen }),
      keepalive: true,
      signal: AbortSignal.timeout(20_000),
    });
    return antwort.ok;
  } catch {
    return false;
  }
}
