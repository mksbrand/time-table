import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE, isValidAdminSession } from "@/lib/admin-session";
import { isSchoolCode } from "@/lib/schools";
import { validateSheetUrl } from "@/lib/sheet-url";
import { listSchoolSheets, saveSchoolSheet } from "@/lib/supabase";

export const dynamic = "force-dynamic";

async function authorized(request: NextRequest) {
  return isValidAdminSession(request.cookies.get(ADMIN_COOKIE)?.value);
}

export async function GET(request: NextRequest) {
  if (!(await authorized(request))) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  try {
    return NextResponse.json({ schools: await listSchoolSheets() }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not load connections." }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  if (!(await authorized(request))) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  try {
    const body = await request.json();
    if (!isSchoolCode(body.school)) return NextResponse.json({ error: "Choose a valid school." }, { status: 400 });
    const rawUrl = typeof body.sheetUrl === "string" ? body.sheetUrl.trim() : "";
    const record = await saveSchoolSheet({
      school: body.school,
      sheetUrl: rawUrl ? validateSheetUrl(rawUrl) : null,
      active: Boolean(rawUrl),
    });
    return NextResponse.json({ school: record }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not save connection." }, { status: 400 });
  }
}
