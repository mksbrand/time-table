import type { SchoolCode } from "./types";

export const SCHOOL_DETAILS: Record<
  SchoolCode,
  { name: string; degrees: { id: string; label: string; program: string }[] }
> = {
  FSC: {
    name: "FAST School of Computing",
    degrees: [
      { id: "BSCS", label: "BSCS", program: "CS" },
      { id: "BSAI", label: "BSAI", program: "AI" },
      { id: "BSCY", label: "BSCY", program: "CY" },
      { id: "BSDS", label: "BSDS", program: "DS" },
      { id: "BSSE", label: "BSSE", program: "SE" },
    ],
  },
  FSM: {
    name: "FAST School of Management",
    degrees: [
      { id: "BSAF", label: "BSAF", program: "AF" },
      { id: "BSBA", label: "BSBA", program: "BA" },
      { id: "BBA", label: "BBA", program: "BBA" },
      { id: "BSFT", label: "BSFT", program: "FT" },
    ],
  },
  FSE: {
    name: "FAST School of Engineering",
    degrees: [
      { id: "BSEE", label: "BSEE", program: "EE" },
      { id: "BSCE", label: "BSCE", program: "CE" },
    ],
  },
};

export function degreeProgram(school: SchoolCode, degree: string) {
  return SCHOOL_DETAILS[school].degrees.find((item) => item.id === degree)?.program ?? "";
}

export function isSchoolCode(value: unknown): value is SchoolCode {
  return value === "FSC" || value === "FSM" || value === "FSE";
}
