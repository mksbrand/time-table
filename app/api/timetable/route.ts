import { NextRequest, NextResponse } from "next/server";
import { getLiveTimetable } from "@/lib/google-sheets";
import { isSchoolCode } from "@/lib/schools";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const noStore = { "Cache-Control": "no-store, max-age=0, must-revalidate" };

export async function GET(request: NextRequest) {
  const school = request.nextUrl.searchParams.get("school");
  if (!isSchoolCode(school)) {
    return NextResponse.json({ error: "Choose a valid school." }, { status: 400, headers: noStore });
  }
  try {
    return NextResponse.json(await getLiveTimetable(school), { headers: noStore });
  } catch (error) {
    const message = error instanceof Error ? error.message : "The live timetable could not be loaded.";
    return NextResponse.json({ error: message }, { status: 500, headers: noStore });
  }
}
