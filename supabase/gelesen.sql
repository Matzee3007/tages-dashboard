-- Gelesene Meldungen der KI-News (ADR 0017). Einmal über die Supabase-CLI ausführen (docs/tools/Supabase.md).
-- Nur das eine Konto darf lesen, anlegen und löschen: die User UID aus lib/besitzer.ts.

create table public.gelesen (
  link text primary key,
  erstellt timestamptz not null default now()
);

alter table public.gelesen enable row level security;

-- Rechte ausdrücklich, nicht über die Standardrechte von Supabase. Kein update: Eine Zeile wird nur angelegt oder gelöscht.
revoke all on public.gelesen from anon, authenticated;
grant select, insert, delete on public.gelesen to authenticated;

create policy "Besitzer liest" on public.gelesen
  for select to authenticated
  using (auth.uid() = '19c0195a-1112-4a25-96c0-de11af74b01e');

create policy "Besitzer legt an" on public.gelesen
  for insert to authenticated
  with check (auth.uid() = '19c0195a-1112-4a25-96c0-de11af74b01e');

create policy "Besitzer löscht" on public.gelesen
  for delete to authenticated
  using (auth.uid() = '19c0195a-1112-4a25-96c0-de11af74b01e');
