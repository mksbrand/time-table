import "server-only";

import { createClient } from "@supabase/supabase-js";
import type { SchoolCode, SchoolSheetRecord } from "./types";

function client() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error("Supabase is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.");
  }
  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export async function getSchoolSheet(school: SchoolCode) {
  const { data, error } = await client()
    .from("school_sheets")
    .select("id, school, sheet_url, active, created_at, updated_at")
    .eq("school", school)
    .maybeSingle<SchoolSheetRecord>();

  if (error) throw new Error(`Could not load ${school} configuration: ${error.message}`);
  return data;
}

export async function listSchoolSheets() {
  const { data, error } = await client()
    .from("school_sheets")
    .select("id, school, sheet_url, active, created_at, updated_at")
    .order("school", { ascending: true })
    .returns<SchoolSheetRecord[]>();

  if (error) throw new Error(`Could not load school connections: ${error.message}`);
  return data ?? [];
}

export async function saveSchoolSheet(input: {
  school: SchoolCode;
  sheetUrl: string | null;
  active: boolean;
}) {
  const { data, error } = await client()
    .from("school_sheets")
    .upsert(
      { school: input.school, sheet_url: input.sheetUrl, active: input.active },
      { onConflict: "school" },
    )
    .select("id, school, sheet_url, active, created_at, updated_at")
    .single<SchoolSheetRecord>();

  if (error) throw new Error(`Could not save ${input.school}: ${error.message}`);
  return data;
}
