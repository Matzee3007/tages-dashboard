// @vitest-environment node
import type { SupabaseClient } from "@supabase/supabase-js";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { PUT } from "@/app/api/gelesen/route";
import { setzeGelesen } from "@/lib/kacheln/ki-news/gelesen-speicher";
import { erstelleLeseClient } from "@/lib/supabase/server";

vi.mock("@/lib/supabase/server", () => ({ erstelleLeseClient: vi.fn() }));
vi.mock("@/lib/kacheln/ki-news/gelesen-speicher", () => ({
  setzeGelesen: vi.fn(),
}));

const LINK = "https://example.org/1";
const CLIENT = {} as SupabaseClient;

const anfrage = (body: string) =>
  new Request("http://localhost/api/gelesen", { method: "PUT", body });

beforeEach(() => {
  vi.mocked(erstelleLeseClient).mockResolvedValue(CLIENT);
  vi.mocked(setzeGelesen).mockReset();
  vi.mocked(setzeGelesen).mockResolvedValue();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

test.each([true, false])("speichert gelesen: %s", async (gelesen) => {
  const antwort = await PUT(anfrage(JSON.stringify({ link: LINK, gelesen })));

  expect(antwort.status).toBe(204);
  expect(setzeGelesen).toHaveBeenCalledWith(CLIENT, LINK, gelesen);
});

test("ein Link mit 2048 Zeichen geht noch", async () => {
  const link = "https://example.org/".padEnd(2048, "a");
  const antwort = await PUT(anfrage(JSON.stringify({ link, gelesen: true })));
  expect(antwort.status).toBe(204);
});

test.each([
  ["kaputtes JSON", "{"],
  ["null", "null"],
  ["gelesen als Text", JSON.stringify({ link: LINK, gelesen: "ja" })],
  ["kein Link", JSON.stringify({ gelesen: true })],
  [
    "kein Weblink",
    JSON.stringify({ link: "javascript:alert(1)", gelesen: true }),
  ],
  [
    "Link über 2048 Zeichen",
    JSON.stringify({
      link: "https://example.org/".padEnd(2049, "a"),
      gelesen: true,
    }),
  ],
])("%s ergibt 400 und speichert nichts", async (_name, body) => {
  const antwort = await PUT(anfrage(body));

  expect(antwort.status).toBe(400);
  expect(setzeGelesen).not.toHaveBeenCalled();
});

test("scheitert Supabase, meldet die Schnittstelle 503", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.mocked(setzeGelesen).mockRejectedValue(new Error("Ausfall"));

  const antwort = await PUT(
    anfrage(JSON.stringify({ link: LINK, gelesen: true })),
  );

  expect(antwort.status).toBe(503);
});

test("antwortet Supabase nicht, kommt nach 5 Sekunden 503", async () => {
  vi.useFakeTimers();
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.mocked(setzeGelesen).mockReturnValue(new Promise(() => {}));

  const laden = PUT(anfrage(JSON.stringify({ link: LINK, gelesen: true })));
  await vi.advanceTimersByTimeAsync(5000);

  expect((await laden).status).toBe(503);
});
