# Bibelleseplan – die Bibel in einem Jahr

Eine Web-App (PWA), mit der man die ganze Bibel in einem Jahr liest: Montag bis Samstag, der Sonntag ist Ruhetag. Jeder angemeldete Nutzer kann gelesene Tage abhaken, seinen Fortschritt verfolgen, Notizen machen, die Bibel als Audio hören und optional am Community-Ranking teilnehmen.

**Live:** https://bibellesen-in-einem-jahr.vercel.app/

## Inhaltsverzeichnis

- [Funktionen](#funktionen)
- [Der Leseplan](#der-leseplan)
- [Technik](#technik)
- [Projektstruktur](#projektstruktur)
- [Lokal starten](#lokal-starten)
- [Umgebungsvariablen](#umgebungsvariablen)
- [Supabase einrichten](#supabase-einrichten)
- [Veröffentlichen mit Vercel](#veröffentlichen-mit-vercel)
- [Sicherheit](#sicherheit)
- [Bekannte Einschränkungen](#bekannte-einschränkungen)
- [Autor](#autor)

## Funktionen

### Leseplan
- **Leseplan ab 2026** mit Jahresauswahl (2026–2033), jeweils mit Datum und Wochentag
- **Montag bis Samstag lesen**, Sonntage erscheinen als Ruhetage
- **Monatsübersicht** mit 12 Kacheln (Fortschritt pro Monat) und Tagesansicht pro Monat
- **Drei Sprachen:** Deutsch, Französisch, Englisch (Bücher und Oberfläche) – erweiterbar über `LANGUAGES` in `App.tsx`
- **Monats-Export** als PDF (mit Kästchen zum Abhaken) oder Excel

### Fortschritt & Community
- **Anmeldung** mit E-Mail und Passwort (Supabase Auth)
- **Fortschritt:** Häkchen pro Tag, Fortschrittsbalken und Serie gelesener Tage
- **Profil:** Avatar-Upload, Spitzname, Sichtbarkeit (öffentlich/privat)
- **Community-Dashboard:** Ranking mit Medaillen (Top 3 + eigener Rang bei > 10 Nutzern)
- **Notizen pro Tag:** Textfeld pro Tag, in Supabase gespeichert, jederzeit lesbar und editierbar

### Audio-Bibel & Wort des Tages
- **Audio-Bibel** über die YouVersion Platform API:
  - Deutsch: Hoffnung für Alle (HFA)
  - Französisch: La Bible du Semeur (BDS)
  - Englisch: New International Version (NIV)
- **Geschwindigkeitsregler** (0,75× bis 2×)
- **Tages-Leseansicht** mit Playlist: Kapitel werden nacheinander abgespielt; nach dem Ende wird der Tag automatisch als gelesen markiert
- **Wort des Tages** über YouVersion „Verse of the Day" (kuratiert), mit Tages-Offset-Korrektur

### Weitere Features
- **Andacht des Tages** aus der Datenbank (Bibelvers und Gedanke)
- **PWA:** Installierbar auf Android/Desktop (Button) und iOS (Anleitung über Teilen → Zum Home-Bildschirm)
- **Dark Mode:** System / Hell / Dunkel (gespeichert in `localStorage`)
- **Info-Seiten:** About, About Founder, Privacy Policy, Contact, Imprint
- **Passwort ändern** im Profil; **Passwort vergessen** über Supabase (benötigt SMTP)
- **Update-Hinweis** bei neuer Version (Service Worker, mit Bestätigung)
- **Mobil nutzbar:** Auf dem Handy wird die Tabelle als Kartenliste dargestellt, Grid wird einspaltig

## Der Leseplan

Der Plan hat **313 Lesetage** und deckt alle 66 Bücher der Bibel ab. Grundlage ist ein französischer Bibelleseplan (Kalender 2021), der ins Deutsche und Englische übertragen wurde.

- Pro Tag gibt es einen Abschnitt aus dem Alten Testament (AT) und meist einen aus dem Neuen Testament (NT). An manchen Tagen gibt es nur AT.
- Die Plan-Tage werden der Reihe nach auf die Montag-bis-Samstag-Tage des gewählten Jahres verteilt. Die meisten Jahre haben genau 313 Lesetage.
- Hat ein Jahr mehr oder weniger Lesetage (zum Beispiel 2032 mit 314), wird der Plan gleichmäßig gestreckt oder gestaucht.
- Der Plan liegt in `src/data/readingPlan.json`:

```json
{
  "day": 1,
  "ot": { "de": "1. Mose 1-3", "fr": "Genèse 1-3", "en": "Genesis 1-3" },
  "nt": { "de": "Lukas 1", "fr": "Luc 1", "en": "Luke 1" }
}
```

Bei Tagen ohne Text aus dem Neuen Testament ist `nt` gleich `null`.

## Technik

- React und TypeScript, gebaut mit Vite
- Supabase für Anmeldung (Auth), Datenbank (PostgreSQL) und Storage (Avatare)
- YouVersion Platform API (@youversion/platform-core) für Audio-Bibel und „Wort des Tages"
- react-h5-audio-player für die Audio-Wiedergabe
- jsPDF und jspdf-autotable für den PDF-Export, ExcelJS für den Excel-Export (werden erst beim Klick geladen)
- vite-plugin-pwa für PWA (Manifest, Service Worker, Update-Prompt)
- Hosting bei Vercel

## Projektstruktur

```
bibelplan/
├── public/
│   ├── logo.png                Logo (auch als PWA-Icon)
│   ├── favicon.svg
│   └── _redirects              SPA-Routing für Vercel
├── src/
│   ├── data/
│   │   ├── readingPlan.json    Leseplan (313 Tage, DE/FR/EN)
│   │   └── keyVerses.ts        Kuratierte Schlüsselverse (Fallback)
│   ├── lib/
│   │   ├── exportMonth.ts      PDF- und Excel-Export
│   │   ├── supabase.ts         Supabase-Client
│   │   └── useAuth.ts          Anmelden, Registrieren, Abmelden
│   ├── components/
│   │   ├── Dashboard.tsx       Community-Ranking (Top 3 + eigener Rang)
│   │   ├── BibleAudioPlayer.tsx Audio-Player mit Playlist & Geschwindigkeit
│   │   ├── MonthOverview.tsx   Monatsübersicht (12 Kacheln)
│   │   ├── ProfileEditor.tsx   Profil (Avatar, Spitzname, Sichtbarkeit)
│   │   ├── AvatarUpload.tsx    Avatar-Upload (Supabase Storage)
│   │   ├── WordOfDay.tsx       Wort des Tages (YouVersion VOTD)
│   │   ├── DayNote.tsx         Notiz pro Tag
│   │   ├── DayReading.tsx      Tages-Leseansicht mit Playlist
│   │   ├── UpdatePassword.tsx  Passwort zurücksetzen (Route /update-password)
│   │   ├── ChangePassword.tsx  Passwort ändern (im Profil)
│   │   ├── InstallPWA.tsx      Installations-Button + iOS-Anleitung
│   │   ├── UpdatePrompt.tsx    Update-Hinweis (Service Worker)
│   │   ├── LegalPages.tsx      Footer-Links (About, Founder, …)
│   │   ├── AboutPage.tsx
│   │   ├── FounderPage.tsx
│   │   ├── PrivacyPage.tsx
│   │   ├── ContactPage.tsx
│   │   └── ImprintPage.tsx
│   ├── App.tsx                 Oberfläche und Logik
│   ├── App.css                 Gestaltung (inkl. Dark Mode, Mobile)
│   ├── index.css
│   └── main.tsx
├── supabase.sql                Datenbank-Tabellen und Zugriffsregeln
├── .env                        Zugangsdaten (nicht im Repository!)
├── vite.config.ts              Vite + PWA-Konfiguration
└── package.json
```

## Lokal starten

Voraussetzung: [Node.js](https://nodejs.org/) (aktuelle LTS-Version).

```bash
npm install
npm run dev
```

Die Seite läuft dann unter `http://localhost:5173`.

Weitere Befehle:

| Befehl            | Zweck                                         |
| ----------------- | --------------------------------------------- |
| `npm run dev`     | Entwicklungsserver starten                    |
| `npm run build`   | Produktionsversion bauen und Fehler anzeigen  |
| `npm run preview` | gebaute Version lokal ansehen                 |
| `npm run lint`    | Linting mit oxlint                            |

## Umgebungsvariablen

Lege im Hauptordner (neben `package.json`) die Datei `.env.local` an:

```
VITE_SUPABASE_URL=https://DEIN-PROJEKT.supabase.co
VITE_SUPABASE_ANON_KEY=dein-anon-bzw-publishable-key
VITE_YOUVERSION_APP_KEY=dein-youversion-app-key
```

- Supabase-Werte stehen im Supabase-Dashboard unter Project Settings → API.
- YouVersion App Key bekommst du auf platform.youversion.com (kostenlos, nicht-kommerziell).

Vite liest die Datei nur beim Start – nach einer Änderung muss der Server neu gestartet werden.


## Supabase einrichten

### 1. Tabellen

Führe im **SQL Editor** die folgenden Skripte aus.

**`reading_progress` – Lesefortschritt**

```sql
create table if not exists public.reading_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  year int not null,
  day int not null,
  created_at timestamptz default now()
);

alter table public.reading_progress enable row level security;

create policy "Users manage own progress"
  on public.reading_progress for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Public progress readable"
  on public.reading_progress for select
  to authenticated
  using (
    user_id = (select auth.uid())
    or exists (
      select 1 from public.profiles p
      where p.id = reading_progress.user_id
        and p.progress_visibility = 'public'
    )
  );
```

**`daily_devotions` – Andacht des Tages**

```sql
alter table public.daily_devotions enable row level security;

create policy "Alle duerfen lesen"
  on public.daily_devotions for select to anon, authenticated
  using (true);
```

**`profiles` – Profil, Avatar, Sichtbarkeit, Spitzname**

```sql
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  avatar_url text,
  nickname text,
  progress_visibility text default 'private'
    check (progress_visibility in ('public', 'private')),
  updated_at timestamptz default now()
);

alter table public.profiles enable row level security;

create policy "Public profiles are viewable by everyone"
  on public.profiles for select
  using (true);

create policy "Users can update own profile"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Trigger: Profil bei Registrierung anlegen
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id)
  values (new.id)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- RPC: Avatar, Spitzname, Sichtbarkeit in einem Aufruf speichern
create or replace function public.update_my_profile(
  new_avatar_url text,
  new_nickname text,
  new_visibility text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, avatar_url, nickname, progress_visibility)
  values (
    auth.uid(),
    new_avatar_url,
    nullif(trim(new_nickname), ''),
    coalesce(nullif(new_visibility, ''), 'private')
  )
  on conflict (id) do update
  set
    avatar_url = coalesce(new_avatar_url, public.profiles.avatar_url),
    nickname = coalesce(nullif(trim(new_nickname), ''), public.profiles.nickname),
    progress_visibility = coalesce(nullif(new_visibility, ''), public.profiles.progress_visibility),
    updated_at = now();
end;
$$;

grant execute on function public.update_my_profile(text, text, text) to authenticated;
```

**`reading_notes` – Notizen pro Tag**

```sql
create table if not exists public.reading_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  year int not null,
  day int not null,
  note text,
  updated_at timestamptz default now(),
  unique (user_id, year, day)
);

alter table public.reading_notes enable row level security;

create policy "Users manage own notes"
  on public.reading_notes for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
```

**`avatars` – Storage-Bucket**
Bucket im Supabase-Dashboard unter **Storage → New bucket** anlegen: Name `avatars`, **Public aus**. Dann:

```sql
create policy "Users upload own avatar"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );

create policy "Users read own avatar"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'avatars'
    and (
      (storage.foldername(name))[1] = (select auth.uid()::text)
      or exists (
        select 1 from public.profiles p
        where p.id::text = (storage.foldername(name))[1]
          and p.progress_visibility = 'public'
      )
    )
  );

create policy "Users update own avatar"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );
```

### 2. Anmeldung

1. Öffne **Authentication → Sign In / Providers → Email**.
2. Schalte **Confirm email** aus. Dann ist man nach der Registrierung sofort angemeldet.
3. Trage unter **Authentication → URL Configuration** deine Live-Adresse als **Site URL** ein und füge `http://localhost:5173` sowie `https://bibellesen-in-einem-jahr.vercel.app/update-password` als Redirect-URLs hinzu.


### 3. E-Mail-Versand (optional, für „Passwort vergessen")

Ohne eigenen SMTP-Dienst kann Supabase nur an Mitglieder des eigenen Teams senden. Für zuverlässigen Versand:
- **Authentication → Emails → SMTP Settings**
- Anbieter z. B. Resend (`smtp.resend.com`, Port 465, Username `resend`, Passwort = API Key)
- Eigene Domain nötig (Verifizierung bei Resend)
Ohne SMTP: Passwörter manuell im Supabase-Dashboard unter **Authentication → Users** zurücksetzen.


## Veröffentlichen mit Vercel

1. Importiere das Projekt bei [vercel.com](https://vercel.com) (Framework: Vite).
2. Trage unter **Settings → Environment Variables** die drei Variablen `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` und `VITE_YOUVERSION_APP_KEY` ein.
3. Starte ein neues Deployment. Ohne neues Deployment kennt die Live-Seite die Variablen nicht.
4. `public/_redirects` sorgt dafür, dass direkte URLs (z. B. `/about`, `/update-password`) nach einem Neuladen nicht 404 zeigen.

Schlägt der Build fehl, zeigt `npm run build` lokal denselben Fehler.

## Sicherheit

- Der **anon-Key** ist öffentlich und steckt im Code der Seite. Das ist so vorgesehen. Geschützt sind die Daten durch die Zugriffsregeln (Row Level Security) in der Datenbank. Aktiviere sie deshalb für **jede** Tabelle.
- Verwende im Frontend **niemals** den `service_role`-Key.
- `.env.local` gehört nicht ins Repository (steht in `.gitignore`).
- Der **YouVersion App Key** ist ebenfalls öffentlich (Client-seitig). Die Nutzung ist nur für nicht-kommerzielle Anwendungen erlaubt (keine Werbung, keine Paywalls).

## Bekannte Einschränkungen

- **Passwort vergessen** funktioniert nur mit konfiguriertem SMTP (eigene Domain nötig). Ohne SMTP muss der Administrator das Passwort im Supabase-Dashboard zurücksetzen; danach kann der Nutzer es im Profil ändern.
- Die E-Mail-Adressen werden bei der Registrierung nicht geprüft.
- **iOS-Installation** erfordert Safari und den Weg über Teilen → Zum Home-Bildschirm (Apple erlaubt keinen automatischen Installations-Dialog).
- **Offline-Nutzung** ist über den Service Worker nur eingeschränkt möglich (die App cached die Oberfläche, nicht die Bibeltexte/Audio).
- **PWA-Update**s auf iOS werden erst nach einem Neustart der App zuverlässig geladen.

## Autor

© MMpoka – [LinkedIn](https://www.linkedin.com/in/herv%C3%A9-roland-mpoka-mayo/)
