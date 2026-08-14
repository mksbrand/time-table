# Branded FAST Timetable

A production-ready, installable Progressive Web App for FAST students. It reads connected Google Sheets **server-side**, discovers timetable sections dynamically, and refreshes live data every minute.

## What is included

- Student-first, responsive timetable flow for FSC, FSM, and FSE
- Degree choices: FSC (BSCS, BSAI, BSCY, BSDS, BSSE), FSM (BSAF, BSBA, BBA, BSFT), FSE (BSEE, BSCE)
- Dynamic section, day, batch, repeat-course, time, and room discovery from Google Sheets
- Live refresh, manual refresh, sync timestamp, and connection state
- Secure `/admin/login` and `/admin` portal for adding or changing each school’s Google Sheet URL
- Supabase-backed configuration with Row Level Security, accessed only from the server
- Google Sheets API service-account access, accessed only from the server
- Installable PWA manifest, icons, install button, and a service worker that never caches API responses

## Quick start

1. Install Node.js 20.9 or newer, then run `npm install`.
2. Copy `.env.example` to `.env.local` and set every value.
3. In Supabase, run [`supabase/schema.sql`](supabase/schema.sql).
4. Share the timetable spreadsheet with the Google service-account email as **Viewer**.
5. Start the app with `npm run dev`, then open `http://localhost:3000`.
6. Sign in at `http://localhost:3000/admin/login` to manage sheet URLs.

See [`SETUP.md`](SETUP.md) for the complete Google Cloud, Supabase, and Vercel deployment guide.

## Security model

`GOOGLE_SERVICE_ACCOUNT_JSON`, `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_PASSWORD`, and `ADMIN_JWT_SECRET` are only read by server-side modules and API routes. Never give any of them a `NEXT_PUBLIC_` prefix. The browser receives parsed timetable entries only.
