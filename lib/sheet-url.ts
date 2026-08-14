import "server-only";

export function spreadsheetIdFromUrl(sheetUrl: string) {
  let url: URL;
  try {
    url = new URL(sheetUrl.trim());
  } catch {
    throw new Error("Enter a valid Google Sheets URL.");
  }

  if (url.protocol !== "https:" || !/(^|\.)docs\.google\.com$/i.test(url.hostname)) {
    throw new Error("Use a https://docs.google.com/spreadsheets/... URL.");
  }

  const match = url.pathname.match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/);
  if (!match) throw new Error("That Google Sheets URL does not contain a spreadsheet ID.");
  return match[1];
}

export function validateSheetUrl(sheetUrl: string) {
  spreadsheetIdFromUrl(sheetUrl);
  return sheetUrl.trim();
}
