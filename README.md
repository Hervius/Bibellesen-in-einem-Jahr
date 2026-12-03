# Bibelleseplan – die Bibel in einem Jahr

Eine Web-App, mit der man die ganze Bibel in einem Jahr liest: Montag bis Samstag, der Sonntag ist Ruhetag. Jeder angemeldete Nutzer kann gelesene Tage abhaken und sieht seinen Fortschritt und seine aktuelle Serie.

**Live:** https://bibellesen-in-einem-jahr.vercel.app/

## Funktionen

- **Leseplan ab 2026** mit Jahresauswahl, jeweils mit Datum und Wochentag
- **Montag bis Samstag lesen**, Sonntage erscheinen als Ruhetage
- **Drei Sprachen:** Deutsch, Französisch und Englisch (Bibelbücher und Oberfläche)
- **Anmeldung** mit E-Mail und Passwort (Supabase Auth)
- **Fortschritt:** Häkchen pro Tag, Fortschrittsbalken und Serie gelesener Tage
- **Andacht des Tages** aus der Datenbank (Bibelvers und Gedanke)
- **Monats-Export** als PDF (mit Kästchen zum Abhaken von Hand) oder Excel
- **Mobil nutzbar:** Auf dem Handy wird die Tabelle als Kartenliste dargestellt

## Der Leseplan

Der Plan hat **313 Lesetage** und deckt alle 66 Bücher der Bibel ab. Grundlage ist ein französischer Bibelleseplan (Kalender 2021), der ins Deutsche und Englische übertragen wurde.

- Pro Tag gibt es einen Abschnitt aus dem Alten Testament (AT) und meist einen aus dem Neuen Testament (NT). An manchen Tagen gibt es nur AT.
- Die Plan-Tage werden der Reihe nach auf die Montag-bis-Samstag-Tage des gewählten Jahres verteilt. Die meisten Jahre haben genau 313 Lesetage.
- Hat ein Jahr mehr oder weniger Lesetage (zum Beispiel 2032 mit 314), wird der Plan gleichmäßig gestreckt oder gestaucht.
- Der Plan liegt in `src/data/readingPlan.json`:

```json
{
  "day": 1,
  "ot": { "de": "1. Mose 1-3", "fr": "Gn 1-3", "en": "Genesis 1-3" },
  "nt": { "de": "Lukas 1", "fr": "Lc 1", "en": "Luke 1" }
}
```

Bei Tagen ohne Text aus dem Neuen Testament ist `nt` gleich `null`.

## Technik

- React und TypeScript, gebaut mit Vite
- Supabase für Anmeldung (Auth) und Datenbank (PostgreSQL)
- jsPDF und jspdf-autotable für den PDF-Export, ExcelJS für den Excel-Export (werden erst beim Klick geladen)
- Hosting bei Vercel

## Projektstruktur

```
bibelplan/
├── public/
├── src/
│   ├── data/
│   │   └── readingPlan.json    Leseplan (313 Tage, DE/FR/EN)
│   ├── lib/
│   │   ├── exportMonth.ts      PDF- und Excel-Export
│   │   ├── supabase.ts         Supabase-Client
│   │   └── useAuth.ts          Anmelden, Registrieren, Abmelden
│   ├── App.tsx                 Oberfläche und Logik
│   ├── App.css                 Gestaltung
│   ├── index.css
│   └── main.tsx
├── supabase.sql                Datenbank-Tabelle und Zugriffsregeln
├── .env.local                  Zugangsdaten (nicht im Repository!)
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

## Umgebungsvariablen

Lege im Hauptordner (neben `package.json`) die Datei `.env.local` an:

```
VITE_SUPABASE_URL=https://DEIN-PROJEKT.supabase.co
VITE_SUPABASE_ANON_KEY=dein-anon-bzw-publishable-key
```

Beide Werte stehen im Supabase-Dashboard unter **Project Settings → API**. Vite liest die Datei nur beim Start, nach einer Änderung muss der Server neu gestartet werden.

## Supabase einrichten

### 1. Tabellen

Führe im **SQL Editor** den Inhalt von `supabase.sql` aus. Er legt die Tabelle `reading_progress` an. Jeder Nutzer sieht und ändert nur seine eigenen Häkchen (Row Level Security).

| Spalte    | Bedeutung                       |
| --------- | ------------------------------- |
| `user_id` | Nutzer (Verweis auf `auth.users`) |
| `year`    | Jahr, zum Beispiel 2026         |
| `day`     | Tag im Jahr (1 bis 366)         |
| `read_at` | Zeitpunkt des Abhakens          |

Für die Andacht des Tages braucht die App die Tabelle `daily_devotions` mit den Spalten `day` (Tag im Jahr), `verse` (Bibelvers) und `thought` (Gedanke). Sie soll für alle lesbar, aber nicht veränderbar sein:

```sql
alter table public.daily_devotions enable row level security;

create policy "Alle duerfen lesen"
  on public.daily_devotions for select to anon, authenticated
  using (true);
```

Die Einträge pflegst du im Supabase-Dashboard unter **Table Editor**.

### 2. Anmeldung

1. Öffne **Authentication → Sign In / Providers → Email**.
2. Schalte **Confirm email** aus. Dann ist man nach der Registrierung sofort angemeldet, und es wird keine Bestätigungsmail verschickt.
3. Trage unter **Authentication → URL Configuration** deine Live-Adresse als **Site URL** ein und füge `http://localhost:5173` als Redirect-URL hinzu.

## Veröffentlichen mit Vercel

1. Importiere das Projekt bei [vercel.com](https://vercel.com) (Framework: Vite).
2. Trage unter **Settings → Environment Variables** die beiden Variablen `VITE_SUPABASE_URL` und `VITE_SUPABASE_ANON_KEY` ein.
3. Starte ein neues Deployment. Ohne neues Deployment kennt die Live-Seite die Variablen nicht.

Schlägt der Build fehl, zeigt `npm run build` lokal denselben Fehler.

## Sicherheit

- Der **anon-Key** ist öffentlich und steckt im Code der Seite. Das ist so vorgesehen. Geschützt sind die Daten durch die Zugriffsregeln (Row Level Security) in der Datenbank. Aktiviere sie deshalb für **jede** Tabelle.
- Verwende im Frontend **niemals** den `service_role`-Key.
- `.env.local` gehört nicht ins Repository (steht in `.gitignore`).

## Bekannte Einschränkungen

- Ohne E-Mail-Versand kann ein **vergessenes Passwort nicht zurückgesetzt** werden. In diesem Fall löschst du das Konto im Supabase-Dashboard unter **Authentication → Users**, und die Person legt es neu an. Der alte Fortschritt ist dann weg.
- Die E-Mail-Adressen werden bei der Registrierung nicht geprüft.
- Für Passwort-Zurücksetzen und bestätigte Adressen bräuchte Supabase einen eigenen SMTP-Dienst. Dafür ist eine eigene Domain nötig.

## Autor

© MMpoka – [LinkedIn](https://www.linkedin.com/in/herv%C3%A9-roland-mpoka-mayo/)
