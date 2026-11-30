-- Im Supabase-Dashboard unter "SQL Editor" einmal ausführen.

create table if not exists public.reading_progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  year    int  not null check (year between 2026 and 2100),
  day     int  not null check (day between 1 and 366),  -- Lesetag-Nummer im Plan
  read_at timestamptz not null default now(),
  primary key (user_id, year, day)
);

-- Jeder Nutzer sieht und ändert nur seine eigenen Häkchen
alter table public.reading_progress enable row level security;

grant select, insert, delete on public.reading_progress to authenticated;

create policy "Eigene Haekchen lesen"
  on public.reading_progress for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Eigene Haekchen anlegen"
  on public.reading_progress for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Eigene Haekchen loeschen"
  on public.reading_progress for delete to authenticated
  using ((select auth.uid()) = user_id);
