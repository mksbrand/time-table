# Reusable build prompt

Build a production-ready Progressive Web App called **Branded FAST Timetable** for FAST university students using Next.js App Router, TypeScript, React, responsive CSS, `googleapis`, Supabase PostgreSQL (`@supabase/supabase-js`), and `jose`.

The landing page heading must be **Welcome to Branded FAST Timetable** and the footer must say **Made by MKS Brand**. Make it premium, minimal, mobile-first, accessible, installable on Android, iPhone, laptops, and desktops.

Support FSC (BSCS, BSAI, BSCY, BSDS, BSSE), FSM (BSAF, BSBA, BBA, BSFT), and FSE (BSEE, BSCE). Show all schools from launch. FSC starts connected to this sheet:

`https://docs.google.com/spreadsheets/d/1vlTuotLw34fedME3gNQj09cZw-todVomxAiu5P1wZ6Q/htmlview?gid=1174567785`

FSM and FSE must be connectable later without application-code changes.

Student flow: Select School → Select Degree → Select Student Status (Regular / Repeater) → Select Batch / Original Batch → Select Section → Select Day. Sections, batches, and days must be dynamically discovered from live Google Sheets, never hard-coded. Regular students see normal matching entries; repeaters see normal entries plus repeat-area entries matching their original batch and section. Display a card/list timetable with time, course, room, optional batch, loading, empty state, live/sync state, visible last sync time, Refresh Now, and PWA install button. Do not display a raw spreadsheet.

Read sheets only through server-side Google Sheets API using `GOOGLE_SERVICE_ACCOUNT_JSON`. Never expose service-account credentials in browser code. Use no-store for API data, automatic approximately 60-second refresh, and manual refresh. Parse visually formatted sheets dynamically: weekday tabs, room rows, time columns, merged cells, program/batch headings, normal cells, shared courses (for example `AI/DS-B` applies to AI-B and DS-B), no-section shared courses, labs, and repeat-only areas. Do not invent a batch if no explicit marker exists. Build the parser for extensibility to a future section-to-batch mapping table.

Create secure `/admin/login` and `/admin`. Login must validate an environment-variable `ADMIN_PASSWORD` server-side and issue a signed, secure, HTTP-only cookie using `ADMIN_JWT_SECRET`. The portal has FSC/FSM/FSE cards with Google Sheet URL input, Save, saved success state, and error state. Store them in Supabase table `school_sheets`: UUID id, unique school, sheet_url, active, created_at, updated_at. Enable RLS and use `SUPABASE_SERVICE_ROLE_KEY` only on the server.

Implement `app/manifest.ts`, `public/sw.js`, service-worker registration, 192x192 and 512x512 PNG icons, standalone display, and `beforeinstallprompt` install handling. The service worker may cache only app shell/static pages and must never cache `/api/*`.

Include `.env.example` with `GOOGLE_SERVICE_ACCOUNT_JSON`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_PASSWORD`, `ADMIN_JWT_SECRET`, and `NEXT_PUBLIC_REFRESH_MS`; Supabase SQL with RLS; and thorough setup documentation for Google Cloud, Sheets API, service account sharing, Supabase, Vercel, FSC configuration, and later FSM/FSE configuration. Do not include fake timetable data or client-visible secrets.
