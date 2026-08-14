# Deployment and setup guide

## 1. Create a Google Cloud project

1. Go to Google Cloud Console and create (or select) a project.
2. In **APIs & Services → Library**, enable **Google Sheets API**.
3. Go to **IAM & Admin → Service Accounts** and create a dedicated service account, for example `fast-timetable-reader`.
4. Open that service account, create a JSON key, and download it. Treat the file like a password.
5. Copy the complete JSON into `GOOGLE_SERVICE_ACCOUNT_JSON` as a single-line value in your deployment environment.

## 2. Share the spreadsheet safely

Open the Google Sheet and share it with the service account’s `client_email` from the JSON key as **Viewer**. The sheet does not need to be publicly editable or published. The application reads it through the Google Sheets API, not from a browser.

## 3. Create the Supabase table

1. Create a Supabase project.
2. In the SQL Editor, run [`supabase/schema.sql`](supabase/schema.sql).
3. From **Project Settings → API**, copy the project URL and the **service_role** key into server environment variables:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`

The SQL enables Row Level Security. Browser roles receive no policy and cannot read or modify the connection records. The server uses the service-role key only for its own secure API routes.

The included seed marks FSC as active with the supplied timetable URL. FSM and FSE are included as inactive placeholders and can be connected later in the admin portal.

## 4. Configure environment variables

Copy `.env.example` to `.env.local` locally. Set:

| Variable | Purpose |
| --- | --- |
| `GOOGLE_SERVICE_ACCOUNT_JSON` | Entire Google service-account JSON, on one line |
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only Supabase service-role key |
| `ADMIN_PASSWORD` | Password for `/admin/login` |
| `ADMIN_JWT_SECRET` | Random secret of at least 32 characters for signed admin cookies |
| `NEXT_PUBLIC_REFRESH_MS` | Optional refresh interval; defaults to `60000` |

Generate a strong JWT secret with `openssl rand -base64 48`. Never commit `.env.local`, and never use `NEXT_PUBLIC_` for any secret.

## 5. Run locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. The student view reads a sheet only after a school is selected. Visit `/admin/login` to update a connection.

## 6. Add the FSC source

The schema seeds FSC with the source requested for this app. To replace it or confirm it:

1. Sign in at `/admin/login`.
2. On **FSC — FAST School of Computing**, paste the Google Sheets URL.
3. Select **Save connection**. A saved state confirms persistence; an actionable error appears if the URL is invalid or Supabase is unavailable.
4. Ensure the sheet is shared with the service account, then select FSC in the student view.

The URL may be a normal Google Sheets edit/view URL or an `htmlview` link. The application extracts only the spreadsheet ID server-side.

## 7. Add FSM and FSE later

No code change is required. Share each new spreadsheet with the same service account, then paste its URL into the FSM or FSE card in `/admin` and save. The school becomes available on the student landing page on the next refresh.

## 8. Deploy to Vercel

1. Push this folder to a Git repository and import it into Vercel.
2. Add all six environment variables in **Project Settings → Environment Variables** for Production (and Preview if desired).
3. Deploy. Vercel automatically runs `npm run build`.
4. Use HTTPS in production; it is required for PWA installation and lets the admin cookie use the `Secure` attribute.

The project uses standard Node-compatible route handlers. It is also deployable to another Node-compatible host with `npm run build` followed by `npm start`.

## Live-data behavior

Every timetable request sends `Cache-Control: no-store`, and the browser asks for new parsed data roughly every 60 seconds (configurable). Students can also use **Refresh now**. The service worker deliberately bypasses `/api/`, so a changed Google Sheet is reflected on the next refresh instead of being served from an offline cache.

## Parser notes

The parser is designed for visually formatted, non-normalized Google Sheets. It expands merged cells and dynamically derives day tabs, time headers, room rows, sections, programs, explicit years/batches, shared-program cells, and repeat-area cells. Section choices are never maintained as a hard-coded list. Since the source may omit batch labels, it only offers batch labels explicitly present in the sheet; a later mapping table can be added without changing the UI contract.
