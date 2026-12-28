// @vitest-environment node
import type { SupabaseClient } from "@supabase/supabase-js";
import { expect, test, vi } from "vitest";
import {
  leseGelesen,
  setzeGelesen,
} from "@/lib/kacheln/ki-news/gelesen-speicher";

const LINK = "https://example.org/1";

// Attrappe des Supabase-Clients: merkt sich Tabelle, Abfrage, Anlegen und Löschen.
function attrappe(antwort: { data?: unknown; error: unknown }) {
  const inAbfrage = vi.fn().mockResolvedValue(antwort);
  const select = vi.fn(() => ({ in: inAbfrage }));
  const upsert = vi.fn().mockResolvedValue(antwort);
  const eq = vi.fn().mockResolvedValue(antwort);
  const loeschen = vi.fn(() => ({ eq }));
  const from = vi.fn(() => ({ select, upsert, delete: loeschen }));
  return {
    client: { from } as unknown as SupabaseClient,
    from,
    inAbfrage,
    upsert,
    loeschen,
    eq,
  };
}

test("liest, welche der gefragten Links gelesen sind", async () => {
  const db = attrappe({ data: [{ link: LINK }], error: null });

  const gelesen = await leseGelesen(db.client, [LINK, "https://example.org/2"]);

  expect(gelesen).toEqual(new Set([LINK]));
  expect(db.from).toHaveBeenCalledWith("gelesen");
  expect(db.inAbfrage).toHaveBeenCalledWith("link", [
    LINK,
    "https://example.org/2",
  ]);
});

test("gelesen legt den Link an, ein zweites Mal ändert nichts", async () => {
  const db = attrappe({ error: null });

  await setzeGelesen(db.client, LINK, true);

  // ignoreDuplicates: Die Tabelle erlaubt kein Ändern, nur Anlegen und Löschen.
  expect(db.upsert).toHaveBeenCalledWith(
    { link: LINK },
    { onConflict: "link", ignoreDuplicates: true },
  );
  expect(db.loeschen).not.toHaveBeenCalled();
});

test("ungelesen löscht nur diesen Link", async () => {
  const db = attrappe({ error: null });

  await setzeGelesen(db.client, LINK, false);

  expect(db.eq).toHaveBeenCalledWith("link", LINK);
  expect(db.upsert).not.toHaveBeenCalled();
});

test("Fehler von Supabase werden geworfen", async () => {
  const fehler = new Error("permission denied");
  const db = attrappe({ data: null, error: fehler });

  await expect(leseGelesen(db.client, [LINK])).rejects.toBe(fehler);
  await expect(setzeGelesen(db.client, LINK, true)).rejects.toBe(fehler);
  await expect(setzeGelesen(db.client, LINK, false)).rejects.toBe(fehler);
});
