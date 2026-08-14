export const SCHOOL_CODES = ["FSC", "FSM", "FSE"] as const;
export type SchoolCode = (typeof SCHOOL_CODES)[number];

export type StudentStatus = "regular" | "repeater";

export type ParsedCourse = {
  id: string;
  day: string;
  time: string | null;
  course: string;
  room: string | null;
  programs: string[];
  sections: string[];
  batches: string[];
  repeatOnly: boolean;
};

export type SchoolTimetable = {
  school: SchoolCode;
  connected: boolean;
  syncedAt: string;
  days: string[];
  sectionsByDegree: Record<string, string[]>;
  batches: string[];
  courses: ParsedCourse[];
};

export type SchoolSheetRecord = {
  id: string;
  school: SchoolCode;
  sheet_url: string | null;
  active: boolean;
  created_at: string;
  updated_at: string;
};
