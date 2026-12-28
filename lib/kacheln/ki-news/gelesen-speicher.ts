import type { SupabaseClient } from "@supabase/supabase-js";

const TABELLE = "gelesen";

// Welche der Links gelesen sind. Die Tabelle liefert nur dem angemeldeten Besitzer Zeilen (RLS, supabase/gelesen.sql).
export async function leseGelesen(
  client: SupabaseClient,
  links: string[],
): Promise<Set<string>> {
  const { data, error } = await client
    .from(TABELLE)
    .select("link")
    .in("link", links);
  if (error) throw error;
  return new Set(data.map((zeile) => zeile.link));
}

export async function setzeGelesen(
  client: SupabaseClient,
  link: string,
  gelesen: boolean,
): Promise<void> {
  const tabelle = client.from(TABELLE);
  // ignoreDuplicates: Ändern ist in der Tabelle nicht erlaubt, ein zweites Anlegen soll trotzdem gelingen.
  const { error } = gelesen
    ? await tabelle.upsert(
        { link },
        { onConflict: "link", ignoreDuplicates: true },
      )
    : await tabelle.delete().eq("link", link);
  if (error) throw error;
}
