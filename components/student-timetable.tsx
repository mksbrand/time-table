"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { InstallButton } from "./install-button";
import { SCHOOL_DETAILS, degreeProgram } from "@/lib/schools";
import type { ParsedCourse, SchoolCode, SchoolTimetable, StudentStatus } from "@/lib/types";

const refreshInterval = Math.max(Number(process.env.NEXT_PUBLIC_REFRESH_MS ?? 60_000), 30_000);

function courseMatches(
  course: ParsedCourse,
  school: SchoolCode,
  degree: string,
  section: string,
  batch: string,
  status: StudentStatus,
) {
  const program = degreeProgram(school, degree);
  if (course.programs.length > 0 && !course.programs.includes(program)) return false;
  if (section && course.sections.length > 0 && !course.sections.includes(section)) return false;
  if (batch && course.batches.length > 0 && !course.batches.includes(batch)) return false;
  return status === "repeater" || !course.repeatOnly;
}

function sortCourses(courses: ParsedCourse[]) {
  return [...courses].sort((first, second) => {
    const byTime = (first.time ?? "99:99").localeCompare(second.time ?? "99:99");
    return byTime || first.course.localeCompare(second.course);
  });
}

export function StudentTimetable() {
  const [school, setSchool] = useState<SchoolCode | null>(null);
  const [degree, setDegree] = useState("");
  const [status, setStatus] = useState<StudentStatus | null>(null);
  const [batch, setBatch] = useState("");
  const [section, setSection] = useState("");
  const [day, setDay] = useState("");
  const [timetable, setTimetable] = useState<SchoolTimetable | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    if (!school) return;
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/timetable?school=${school}`, { cache: "no-store" });
      const payload = (await response.json()) as SchoolTimetable & { error?: string };
      if (!response.ok) throw new Error(payload.error ?? "The live timetable could not be loaded.");
      setTimetable(payload);
      setDay((currentDay) => (currentDay && payload.days.includes(currentDay) ? currentDay : payload.days[0] ?? ""));
    } catch (reason) {
      setTimetable(null);
      setError(reason instanceof Error ? reason.message : "The live timetable could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [school]);

  useEffect(() => {
    void refresh();
    if (!school) return;
    const timer = window.setInterval(() => void refresh(), refreshInterval);
    return () => window.clearInterval(timer);
  }, [school, refresh]);

  const sections = school && degree ? timetable?.sectionsByDegree[degree] ?? [] : [];
  const visibleCourses = useMemo(() => {
    if (!school || !degree || !status || !section || !day || !timetable) return [];
    return sortCourses(
      timetable.courses.filter(
        (course) =>
          course.day === day && courseMatches(course, school, degree, section, batch, status),
      ),
    );
  }, [batch, day, degree, school, section, status, timetable]);

  function selectSchool(nextSchool: SchoolCode) {
    setSchool(nextSchool);
    setDegree("");
    setStatus(null);
    setBatch("");
    setSection("");
    setDay("");
    setTimetable(null);
  }

  function selectDegree(nextDegree: string) {
    setDegree(nextDegree);
    setStatus(null);
    setBatch("");
    setSection("");
  }

  const connected = timetable?.connected;
  const canChooseDegree = Boolean(school && connected && !loading);
  const lastSync = timetable?.syncedAt
    ? new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit", second: "2-digit" }).format(new Date(timetable.syncedAt))
    : null;

  return (
    <main className="student-page">
      <section className="hero" aria-labelledby="page-title">
        <div className="hero-topline">
          <span className="brand-mark" aria-hidden>F</span>
          <span className="eyebrow">FAST student companion</span>
          <InstallButton />
        </div>
        <h1 id="page-title">Welcome to Branded FAST Timetable</h1>
        <p>Find your day in a few simple taps. Timetable updates stay connected to your university sheet.</p>
      </section>

      <section className="selection-panel" aria-label="Timetable filters">
        <div className="panel-heading">
          <div>
            <span className="step-number">01</span>
            <h2>Select School</h2>
          </div>
          {school && (
            <button className="text-button" type="button" onClick={() => void refresh()} disabled={loading}>
              {loading ? "Syncing…" : "↻ Refresh now"}
            </button>
          )}
        </div>
        <div className="choice-grid school-grid">
          {(Object.keys(SCHOOL_DETAILS) as SchoolCode[]).map((code) => (
            <button
              className={`choice-card ${school === code ? "selected" : ""}`}
              key={code}
              type="button"
              onClick={() => selectSchool(code)}
              aria-pressed={school === code}
            >
              <strong>{code}</strong>
              <span>{SCHOOL_DETAILS[code].name.replace("FAST School of ", "")}</span>
            </button>
          ))}
        </div>

        {school && (
          <div className={`sync-status ${error ? "is-error" : connected ? "is-live" : ""}`} role={error ? "alert" : "status"}>
            <span className="status-dot" aria-hidden />
            {loading
              ? `Connecting to ${school}…`
              : error
                ? error
                : connected
                  ? `Live · last synced at ${lastSync}`
                  : `${school} is not connected yet. Ask an administrator to add its Google Sheet.`}
          </div>
        )}

        {school && connected && (
          <div className="flow-stack">
            <div className="selection-step">
              <div className="step-label"><span className="step-number">02</span><h2>Select Degree</h2></div>
              <div className="choice-grid degree-grid">
                {SCHOOL_DETAILS[school].degrees.map((item) => (
                  <button
                    className={`degree-button ${degree === item.id ? "selected" : ""}`}
                    key={item.id}
                    type="button"
                    disabled={!canChooseDegree}
                    onClick={() => selectDegree(item.id)}
                    aria-pressed={degree === item.id}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {degree && (
              <div className="selection-step">
                <div className="step-label"><span className="step-number">03</span><h2>Select Student Status</h2></div>
                <div className="choice-grid status-grid">
                  {(["regular", "repeater"] as StudentStatus[]).map((item) => (
                    <button
                      className={`status-button ${status === item ? "selected" : ""}`}
                      key={item}
                      type="button"
                      onClick={() => {
                        setStatus(item);
                        setBatch("");
                        setSection("");
                      }}
                      aria-pressed={status === item}
                    >
                      <strong>{item === "regular" ? "Regular" : "Repeater"}</strong>
                      <span>{item === "regular" ? "Your normal timetable" : "Include repeat-course areas"}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {status && (
              <div className="selection-step form-step">
                <label htmlFor="batch"><span className="step-number">04</span>{status === "repeater" ? "Select Original Batch" : "Select Batch"}</label>
                {timetable.batches.length > 0 ? (
                  <select id="batch" value={batch} onChange={(event) => setBatch(event.target.value)}>
                    <option value="">All batches / no explicit marker</option>
                    {timetable.batches.map((item) => <option key={item} value={item}>{item}</option>)}
                  </select>
                ) : (
                  <p className="source-note">This source does not show explicit batch markers. Nothing has been guessed.</p>
                )}
              </div>
            )}

            {status && (
              <div className="selection-step form-step">
                <label htmlFor="section"><span className="step-number">05</span>Select Section</label>
                {sections.length > 0 ? (
                  <select id="section" value={section} onChange={(event) => setSection(event.target.value)}>
                    <option value="">Choose your section</option>
                    {sections.map((item) => <option key={item} value={item}>{item}</option>)}
                  </select>
                ) : (
                  <p className="source-note">No sections were discovered for {degree} in the connected sheet yet.</p>
                )}
              </div>
            )}

            {section && (
              <div className="selection-step">
                <div className="step-label"><span className="step-number">06</span><h2>Select Day</h2></div>
                <div className="day-list" role="list">
                  {timetable.days.map((item) => (
                    <button
                      className={`day-button ${day === item ? "selected" : ""}`}
                      type="button"
                      key={item}
                      onClick={() => setDay(item)}
                      aria-pressed={day === item}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {section && day && status && (
        <section className="timetable-panel" aria-live="polite">
          <div className="timetable-heading">
            <div>
              <span className="eyebrow">{day} schedule</span>
              <h2>{section} timetable</h2>
            </div>
            <span className="course-count">{visibleCourses.length} {visibleCourses.length === 1 ? "class" : "classes"}</span>
          </div>
          {visibleCourses.length > 0 ? (
            <ol className="course-list">
              {visibleCourses.map((course) => (
                <li className="course-row" key={course.id}>
                  <div className="course-time">{course.time ?? "Time TBA"}</div>
                  <div className="course-details">
                    <h3>{course.course}</h3>
                    <p>{course.room ? `Room ${course.room.replace(/^room\s+/i, "")}` : "Room to be confirmed"}</p>
                    <div className="course-badges">
                      {course.repeatOnly && <span className="repeat-badge">Repeat course</span>}
                      {course.batches.map((item) => <span key={item}>Batch {item}</span>)}
                      {course.sections.length === 0 && course.programs.length > 0 && <span>Shared course</span>}
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <div className="empty-state">
              <span aria-hidden>⌁</span>
              <h3>No matching classes found</h3>
              <p>Try another day, batch, or section. The source sheet may not have a class scheduled for this selection.</p>
            </div>
          )}
        </section>
      )}

      <footer>Made by MKS Brand</footer>
    </main>
  );
}
