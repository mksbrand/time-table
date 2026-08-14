import "server-only";

import { google } from "googleapis";
import { getSchoolSheet } from "./supabase";
import { spreadsheetIdFromUrl } from "./sheet-url";
import { parseSpreadsheet } from "./timetable-parser";
import { SCHOOL_DETAILS } from "./schools";
import type { SchoolCode, SchoolTimetable } from "./types";

function googleAuth() {
  const rawCredentials = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  if (!rawCredentials) throw new Error("GOOGLE_SERVICE_ACCOUNT_JSON is not configured.");
  let credentials: object;
  try {
    credentials = JSON.parse(rawCredentials);
  } catch {
    throw new Error("GOOGLE_SERVICE_ACCOUNT_JSON must contain valid JSON.");
  }
  return new google.auth.GoogleAuth({
    credentials,
    scopes: ["https://www.googleapis.com/auth/spreadsheets.readonly"],
  });
}

export async function getLiveTimetable(school: SchoolCode): Promise<SchoolTimetable> {
  const config = await getSchoolSheet(school);
  const syncedAt = new Date().toISOString();
  if (!config?.active || !config.sheet_url) {
    return { school, connected: false, syncedAt, days: [], sectionsByDegree: {}, batches: [], courses: [] };
  }

  const sheets = google.sheets({ version: "v4", auth: googleAuth() });
  const spreadsheet = await sheets.spreadsheets.get({
    spreadsheetId: spreadsheetIdFromUrl(config.sheet_url),
    includeGridData: true,
    // Values plus merge locations are deliberately requested; formatted timetables
    // rely on both to reconstruct their visual context.
    fields: "sheets(properties(sheetId,title),merges,data(startRow,startColumn,rowData(values(formattedValue))))",
  });
  const parsed = parseSpreadsheet(spreadsheet.data);
  const sectionsByDegree = Object.fromEntries(
    SCHOOL_DETAILS[school].degrees.map((degree) => [
      degree.id,
      [...new Set(parsed.courses.filter((course) => course.programs.includes(degree.program)).flatMap((course) => course.sections))]
        .sort((a, b) => a.localeCompare(b, undefined, { numeric: true })),
    ]),
  );
  const batches = [...new Set(parsed.courses.flatMap((course) => course.batches))].sort((a, b) =>
    b.localeCompare(a, undefined, { numeric: true }),
  );
  return { school, connected: true, syncedAt, days: parsed.days, sectionsByDegree, batches, courses: parsed.courses };
}
