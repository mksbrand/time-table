import type { sheets_v4 } from "googleapis";
import type { ParsedCourse } from "./types";

type CellGrid = string[][];
type Tags = { programs: Set<string>; sections: Set<string>; batches: Set<string> };

const PROGRAMS = ["CS", "AI", "CY", "DS", "SE", "AF", "BA", "BBA", "FT", "EE", "CE"];
const DEGREE_TO_PROGRAM: Record<string, string> = {
  BSCS: "CS",
  BSAI: "AI",
  BSCY: "CY",
  BSDS: "DS",
  BSSE: "SE",
  BSAF: "AF",
  BSBA: "BA",
  BBA: "BBA",
  BSFT: "FT",
  BSEE: "EE",
  BSCE: "CE",
};
const DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const DAY_ALIASES: Record<string, string> = {
  mon: "Monday", monday: "Monday",
  tue: "Tuesday", tues: "Tuesday", tuesday: "Tuesday",
  wed: "Wednesday", wednesday: "Wednesday",
  thu: "Thursday", thur: "Thursday", thurs: "Thursday", thursday: "Thursday",
  fri: "Friday", friday: "Friday",
  sat: "Saturday", saturday: "Saturday",
  sun: "Sunday", sunday: "Sunday",
};
const TIME_RANGE = /\b(\d{1,2}(?::\d{2})?\s*(?:a\.?m\.?|p\.?m\.?)?)\s*(?:-|–|—|to)\s*(\d{1,2}(?::\d{2})?\s*(?:a\.?m\.?|p\.?m\.?)?)\b/i;
const IGNORABLE_CELL = /^(time|timings?|room|rooms?|venue|class|course|courses|section|sections|batch|batches|program|degree|regular|repeater|repeat(?:\s+courses?)?)$/i;

function compact(value: string) {
  return value.replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
}

function unique(values: Iterable<string>) {
  return [...new Set(values)].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
}

function dayFromTitle(title: string) {
  const normalized = compact(title).toLowerCase();
  const direct = normalized.split(/[^a-z]+/).map((word) => DAY_ALIASES[word]).find(Boolean);
  return direct ?? DAY_NAMES.find((day) => new RegExp(`\\b${day.toLowerCase()}\\b`).test(normalized)) ?? null;
}

function formatTimePart(value: string) {
  const part = compact(value).toUpperCase().replace(/\./g, "");
  const match = part.match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?$/);
  if (!match) return part;
  let hours = Number(match[1]);
  const minutes = match[2] ?? "00";
  const meridiem = match[3];
  if (meridiem === "PM" && hours < 12) hours += 12;
  if (meridiem === "AM" && hours === 12) hours = 0;
  return `${String(hours).padStart(2, "0")}:${minutes}`;
}

function timeFromValue(value: string) {
  const match = compact(value).match(TIME_RANGE);
  if (!match) return null;
  return `${formatTimePart(match[1])}–${formatTimePart(match[2])}`;
}

function emptyTags(): Tags {
  return { programs: new Set(), sections: new Set(), batches: new Set() };
}

function mergeTags(into: Tags, from: Tags) {
  from.programs.forEach((value) => into.programs.add(value));
  from.sections.forEach((value) => into.sections.add(value));
  from.batches.forEach((value) => into.batches.add(value));
}

/** Extracts program / section / explicit batch clues without maintaining a section list. */
function tagsFromValue(value: string): Tags {
  const tags = emptyTags();
  const text = compact(value).toUpperCase();
  const programPattern = PROGRAMS.join("|");

  for (const [degree, program] of Object.entries(DEGREE_TO_PROGRAM)) {
    if (new RegExp(`\\b${degree}\\b`).test(text)) tags.programs.add(program);
  }

  // A shared reference such as AI/DS-B means both AI-B and DS-B.
  const sharedSection = new RegExp(`\\b((?:${programPattern})(?:\\s*\\/\\s*(?:${programPattern}))+)[\\s]*-[\\s]*([A-Z]\\d*)\\b`, "g");
  for (const match of text.matchAll(sharedSection)) {
    match[1].split("/").map(compact).forEach((program) => {
      tags.programs.add(program);
      tags.sections.add(`${program}-${match[2]}`);
    });
  }

  const sectionPattern = new RegExp(`\\b(${programPattern})\\s*-\\s*([A-Z]\\d*)\\b`, "g");
  for (const match of text.matchAll(sectionPattern)) {
    tags.programs.add(match[1]);
    tags.sections.add(`${match[1]}-${match[2]}`);
  }

  // Shared programme values such as AI/DS/SE (without a section) stay useful.
  const sharedPrograms = new RegExp(`\\b(${programPattern})(?:\\s*\\/\\s*(${programPattern}))+\\b`, "g");
  for (const match of text.matchAll(sharedPrograms)) {
    match[0].split("/").map(compact).forEach((program) => tags.programs.add(program));
  }

  for (const program of PROGRAMS) {
    if (new RegExp(`\\b${program}\\b`).test(text)) tags.programs.add(program);
  }

  // Only explicit likely year/batch markers are accepted; no year is inferred.
  for (const match of text.matchAll(/[,(]\s*(20\d{2}|2\d)\s*(?=[,)])/g)) {
    tags.batches.add(match[1]);
  }
  return tags;
}

function courseName(value: string) {
  return compact(
    value
      .replace(TIME_RANGE, " ")
      .replace(/\(([^)]*)\)/g, " ")
      .replace(/\b(repeat(?:er)?(?:\s+courses?)?)\s*:?/gi, " ")
      .replace(/[|•]+/g, " ")
      .replace(/\s{2,}/g, " "),
  ).replace(/^[-:–—\s]+|[-:–—\s]+$/g, "");
}

function isMetadataLabel(title: string, tags: Tags) {
  const normalized = title.toUpperCase().replace(/\s+/g, "");
  if (!normalized || normalized === "REPEAT" || normalized === "REPEATER" || normalized === "REPEATCOURSES") return true;
  if (tags.sections.has(normalized) || tags.programs.has(normalized)) return true;
  if (Object.keys(DEGREE_TO_PROGRAM).includes(normalized)) return true;
  const program = `(?:${PROGRAMS.join("|")})`;
  // CS-A and a shared header such as AI/DS-B are metadata, not courses.
  if (new RegExp(`^${program}(?:/${program})*(?:-[A-Z]\\d*)?$`).test(normalized)) return true;
  if (/\b(?:batch|year|semester|program|degree)\b/i.test(title)) return true;
  return /^\d{2,4}$/.test(normalized);
}

function looksLikeRoom(value: string) {
  const cleaned = compact(value);
  if (!cleaned || timeFromValue(cleaned)) return false;
  return /\b(?:room\s*)?[A-Z]{1,3}\s*-?\s*\d{1,4}\b/i.test(cleaned) || /\b(?:lab|lh)\s*[-#]?\s*\d{1,4}\b/i.test(cleaned);
}

function cleanRoom(value: string) {
  const match = compact(value).match(/(?:room\s*)?[A-Z]{1,3}\s*-?\s*\d{1,4}|(?:lab|lh)\s*[-#]?\s*\d{1,4}/i);
  return match ? compact(match[0]).replace(/\s*\-\s*/g, "-") : null;
}

function buildGrid(sheet: sheets_v4.Schema$Sheet): CellGrid {
  const values = new Map<string, string>();
  let maxRow = 0;
  let maxColumn = 0;

  for (const data of sheet.data ?? []) {
    const startRow = data.startRow ?? 0;
    const startColumn = data.startColumn ?? 0;
    (data.rowData ?? []).forEach((row, rowOffset) => {
      (row.values ?? []).forEach((cell, columnOffset) => {
        const value = compact(cell.formattedValue ?? "");
        const rowIndex = startRow + rowOffset;
        const columnIndex = startColumn + columnOffset;
        if (value) values.set(`${rowIndex}:${columnIndex}`, value);
        maxRow = Math.max(maxRow, rowIndex);
        maxColumn = Math.max(maxColumn, columnIndex);
      });
    });
  }

  const grid = Array.from({ length: maxRow + 1 }, () => Array.from({ length: maxColumn + 1 }, () => ""));
  for (const [position, value] of values) {
    const [row, column] = position.split(":").map(Number);
    grid[row][column] = value;
  }

  // Google returns only the top-left value of a merged area. Make every cell
  // in that area readable before extracting layout context.
  for (const merge of sheet.merges ?? []) {
    const startRow = merge.startRowIndex ?? 0;
    const endRow = merge.endRowIndex ?? startRow + 1;
    const startColumn = merge.startColumnIndex ?? 0;
    const endColumn = merge.endColumnIndex ?? startColumn + 1;
    const source = grid[startRow]?.[startColumn] ?? "";
    if (!source) continue;
    for (let row = startRow; row < Math.min(endRow, grid.length); row += 1) {
      for (let column = startColumn; column < Math.min(endColumn, grid[row].length); column += 1) {
        if (!grid[row][column]) grid[row][column] = source;
      }
    }
  }
  return grid;
}

function nearbyTags(grid: CellGrid, row: number, column: number) {
  const tags = emptyTags();
  const inspect = (value: string) => mergeTags(tags, tagsFromValue(value));
  inspect(grid[row]?.[column] ?? "");
  // Headers commonly sit above a timetable column or to the left of a room row.
  for (let distance = 1; distance <= 6; distance += 1) {
    inspect(grid[row - distance]?.[column] ?? "");
    inspect(grid[row]?.[column - distance] ?? "");
  }
  return tags;
}

function repeatColumnSet(grid: CellGrid) {
  const repeatColumns = new Set<number>();
  for (let row = 0; row < Math.min(14, grid.length); row += 1) {
    grid[row].forEach((value, column) => {
      if (/\brepeat(?:er)?\b/i.test(value)) repeatColumns.add(column);
    });
  }
  return repeatColumns;
}

function isRepeatCell(grid: CellGrid, row: number, column: number, repeatColumns: Set<number>) {
  if (repeatColumns.has(column) || /\brepeat(?:er)?\b/i.test(grid[row]?.[column] ?? "")) return true;
  for (let distance = 1; distance <= 4; distance += 1) {
    if (/\brepeat(?:er)?\b/i.test(grid[row - distance]?.[column] ?? "")) return true;
    if (/\brepeat(?:er)?\b/i.test(grid[row]?.[column - distance] ?? "")) return true;
  }
  return false;
}

function roomForCell(grid: CellGrid, row: number, column: number) {
  for (let distance = 1; distance <= 8; distance += 1) {
    const candidates = [grid[row]?.[column - distance], grid[row]?.[column + distance]];
    for (const candidate of candidates) {
      if (candidate && looksLikeRoom(candidate)) return cleanRoom(candidate);
    }
  }
  return null;
}

function timeIndexes(grid: CellGrid) {
  const byColumn = new Map<number, string>();
  const byRow = new Map<number, string>();
  grid.forEach((row, rowIndex) => {
    row.forEach((value, columnIndex) => {
      const time = timeFromValue(value);
      if (!time) return;
      if (!byColumn.has(columnIndex)) byColumn.set(columnIndex, time);
      if (!byRow.has(rowIndex)) byRow.set(rowIndex, time);
    });
  });
  return { byColumn, byRow };
}

function isCourseCandidate(value: string, title: string, hasLayoutContext: boolean, tags: Tags) {
  if (!title || IGNORABLE_CELL.test(title) || isMetadataLabel(title, tags) || looksLikeRoom(value) || timeFromValue(value)) return false;
  if (!/[A-Za-z]/.test(title) || title.length < 2) return false;
  if (/^(monday|tuesday|wednesday|thursday|friday|saturday|sunday)$/i.test(title)) return false;
  const hasMeaningfulTag = tags.programs.size > 0 || tags.sections.size > 0 || tags.batches.size > 0;
  return hasLayoutContext || hasMeaningfulTag;
}

function parseDaySheet(sheet: sheets_v4.Schema$Sheet, day: string): ParsedCourse[] {
  const grid = buildGrid(sheet);
  const { byColumn, byRow } = timeIndexes(grid);
  const repeatColumns = repeatColumnSet(grid);
  const entries: ParsedCourse[] = [];
  const seen = new Set<string>();

  grid.forEach((rowValues, row) => {
    rowValues.forEach((value, column) => {
      const title = courseName(value);
      const tags = nearbyTags(grid, row, column);
      const room = roomForCell(grid, row, column);
      const time = timeFromValue(value) ?? byColumn.get(column) ?? byRow.get(row) ?? null;
      if (!isCourseCandidate(value, title, Boolean(room || time), tags)) return;

      const programs = unique(tags.programs);
      const sections = unique(tags.sections);
      const batches = unique(tags.batches);
      // A merged course cell is expanded into several visual cells above. One
      // semantic key prevents those merged fragments becoming duplicate classes.
      const key = [day, title, time, room, programs.join(","), sections.join(","), batches.join(","), isRepeatCell(grid, row, column, repeatColumns)].join("|");
      if (seen.has(key)) return;
      seen.add(key);
      entries.push({
        id: `${sheet.properties?.sheetId ?? day}-${row}-${column}`,
        day,
        time,
        course: title,
        room,
        programs,
        sections,
        batches,
        repeatOnly: isRepeatCell(grid, row, column, repeatColumns),
      });
    });
  });
  return entries;
}

export function parseSpreadsheet(spreadsheet: sheets_v4.Schema$Spreadsheet) {
  const courses: ParsedCourse[] = [];
  const days: string[] = [];
  for (const sheet of spreadsheet.sheets ?? []) {
    const day = dayFromTitle(sheet.properties?.title ?? "");
    if (!day) continue;
    days.push(day);
    courses.push(...parseDaySheet(sheet, day));
  }
  return { days: unique(days), courses };
}
