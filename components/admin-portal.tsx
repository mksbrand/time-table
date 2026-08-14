"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { SCHOOL_DETAILS } from "@/lib/schools";
import type { SchoolCode, SchoolSheetRecord } from "@/lib/types";

type ConnectionState = { value: string; state: "idle" | "saving" | "saved" | "error"; message?: string };

const schoolCodes = Object.keys(SCHOOL_DETAILS) as SchoolCode[];

export function AdminPortal() {
  const router = useRouter();
  const [connections, setConnections] = useState<Record<SchoolCode, ConnectionState>>(
    Object.fromEntries(schoolCodes.map((school) => [school, { value: "", state: "idle" }])) as Record<SchoolCode, ConnectionState>,
  );
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setPageError("");
    try {
      const response = await fetch("/api/admin/schools", { cache: "no-store" });
      if (response.status === 401) {
        router.replace("/admin/login");
        return;
      }
      const result = (await response.json()) as { schools?: SchoolSheetRecord[]; error?: string };
      if (!response.ok) throw new Error(result.error ?? "Could not load connections.");
      const bySchool = new Map((result.schools ?? []).map((item) => [item.school, item]));
      setConnections(Object.fromEntries(schoolCodes.map((school) => [school, { value: bySchool.get(school)?.sheet_url ?? "", state: "idle" }])) as Record<SchoolCode, ConnectionState>);
    } catch (reason) {
      setPageError(reason instanceof Error ? reason.message : "Could not load connections.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => { void load(); }, [load]);

  async function save(school: SchoolCode) {
    setConnections((previous) => ({ ...previous, [school]: { ...previous[school], state: "saving", message: undefined } }));
    try {
      const response = await fetch("/api/admin/schools", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ school, sheetUrl: connections[school].value }),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Could not save the connection.");
      setConnections((previous) => ({ ...previous, [school]: { ...previous[school], state: "saved", message: "Saved successfully" } }));
    } catch (reason) {
      setConnections((previous) => ({ ...previous, [school]: { ...previous[school], state: "error", message: reason instanceof Error ? reason.message : "Could not save." } }));
    }
  }

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.replace("/admin/login");
    router.refresh();
  }

  return (
    <main className="admin-page">
      <header className="admin-header">
        <a className="admin-brand" href="/"><span className="brand-mark" aria-hidden>F</span><span>Branded FAST Timetable</span></a>
        <button className="text-button" type="button" onClick={() => void logout()}>Sign out</button>
      </header>
      <section className="admin-intro">
        <span className="eyebrow">Admin Portal</span>
        <h1>School sheet connections</h1>
        <p>Paste a Google Sheets URL for each school. The spreadsheet is accessed only on the server with your service account.</p>
      </section>
      {pageError && <p className="form-error" role="alert">{pageError}</p>}
      {loading ? <div className="admin-loading">Loading saved connections…</div> : (
        <div className="connection-list">
          {schoolCodes.map((school) => {
            const item = connections[school];
            return (
              <section className="connection-card" key={school}>
                <div className="connection-title"><span>{school}</span><div><h2>{SCHOOL_DETAILS[school].name}</h2><p>{item.value ? "Live connection configured" : "Not connected"}</p></div></div>
                <label htmlFor={`sheet-${school}`}>Google Sheet URL</label>
                <input
                  id={`sheet-${school}`}
                  type="url"
                  placeholder="https://docs.google.com/spreadsheets/d/..."
                  value={item.value}
                  onChange={(event) => setConnections((previous) => ({ ...previous, [school]: { value: event.target.value, state: "idle" } }))}
                />
                <div className="connection-actions">
                  <button className="primary-button" type="button" onClick={() => void save(school)} disabled={item.state === "saving"}>
                    {item.state === "saving" ? "Saving…" : "Save connection"}
                  </button>
                  {item.state === "saved" && <span className="saved-state" role="status">✓ {item.message}</span>}
                  {item.state === "error" && <span className="error-state" role="alert">{item.message}</span>}
                </div>
              </section>
            );
          })}
        </div>
      )}
      <footer>Made by MKS Brand</footer>
    </main>
  );
}
