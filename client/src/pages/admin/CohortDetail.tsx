import { useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../../api/client";
import { getErrorMessage } from "../../api/errors";
import type {
  AttendanceStatus,
  Cohort,
  CohortStats,
  ModuleItem,
  ProgressStatus,
  SessionItem,
  Student,
} from "../../types";

const attendanceOptions: AttendanceStatus[] = ["PRESENT", "LATE", "ABSENT", "EXCUSED"];
const progressOptions: ProgressStatus[] = ["NOT_STARTED", "IN_PROGRESS", "COMPLETED"];

export function CohortDetail() {
  const { cohortId } = useParams();
  const [cohort, setCohort] = useState<Cohort | null>(null);
  const [stats, setStats] = useState<CohortStats | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Add student form state
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [createLogin, setCreateLogin] = useState(false);
  const [password, setPassword] = useState("");

  // CSV import state
  const [csv, setCsv] = useState("");
  const [importResult, setImportResult] = useState<string | null>(null);

  // Session form state
  const [sessionDate, setSessionDate] = useState("");
  const [sessionTopic, setSessionTopic] = useState("");

  // Attendance marking state
  const [selectedSessionId, setSelectedSessionId] = useState("");
  const [attendanceDraft, setAttendanceDraft] = useState<Record<string, AttendanceStatus>>({});
  const [attendanceMessage, setAttendanceMessage] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  // Progress marking state
  const [selectedModuleId, setSelectedModuleId] = useState("");
  const [progressDraft, setProgressDraft] = useState<
    Record<string, { status: ProgressStatus; score: string }>
  >({});
  const [progressMessage, setProgressMessage] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const load = () => {
    if (!cohortId) return;
    api.get<Cohort>(`/cohorts/${cohortId}`).then((res) => setCohort(res.data));
    api.get<CohortStats>(`/cohorts/${cohortId}/stats`).then((res) => setStats(res.data));
  };

  useEffect(load, [cohortId]);

  const modules: ModuleItem[] = cohort?.programme?.modules ?? [];
  const students: Student[] = cohort?.students ?? [];
  const sessions: SessionItem[] = cohort?.sessions ?? [];

  const addStudent = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await api.post("/students", {
        firstName,
        lastName,
        email: email || undefined,
        cohortId,
        createLogin,
        password: createLogin ? password : undefined,
      });
      setFirstName("");
      setLastName("");
      setEmail("");
      setCreateLogin(false);
      setPassword("");
      load();
    } catch (err) {
      setError(getErrorMessage(err, "Could not add student. Check the fields (password needs 6+ characters for a login)."));
    }
  };

  const importCsv = async (e: FormEvent) => {
    e.preventDefault();
    setImportResult(null);
    try {
      const { data } = await api.post("/students/import", { cohortId, csv });
      setImportResult(`Imported ${data.imported} students.`);
      setCsv("");
      load();
    } catch (err) {
      setImportResult(getErrorMessage(err, "Import failed. Check the CSV format (header: firstName,lastName,email,phone)."));
    }
  };

  const removeStudent = async (id: string) => {
    if (!confirm("Remove this student from the cohort?")) return;
    setError(null);
    try {
      await api.delete(`/students/${id}`);
      load();
    } catch (err) {
      setError(getErrorMessage(err, "Could not remove student"));
    }
  };

  const addSession = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await api.post("/sessions", { cohortId, date: sessionDate, topic: sessionTopic || undefined });
      setSessionDate("");
      setSessionTopic("");
      load();
    } catch (err) {
      setError(getErrorMessage(err, "Could not add session"));
    }
  };

  const removeSession = async (id: string) => {
    if (!confirm("Delete this session? This also removes its attendance records.")) return;
    setError(null);
    try {
      await api.delete(`/sessions/${id}`);
      if (selectedSessionId === id) setSelectedSessionId("");
      load();
    } catch (err) {
      setError(getErrorMessage(err, "Could not delete session"));
    }
  };

  const submitAttendance = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedSessionId) return;
    setAttendanceMessage(null);
    const records = students.map((s) => ({
      studentId: s.id,
      status: attendanceDraft[s.id] ?? "PRESENT",
    }));
    try {
      await api.post("/attendance", { sessionId: selectedSessionId, records });
      setAttendanceMessage({ type: "success", text: "Attendance saved." });
      load();
    } catch (err) {
      setAttendanceMessage({ type: "error", text: getErrorMessage(err, "Could not save attendance") });
    }
  };

  const submitProgress = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedModuleId) return;
    setProgressMessage(null);
    const records = students.map((s) => ({
      studentId: s.id,
      status: progressDraft[s.id]?.status ?? "NOT_STARTED",
      score: progressDraft[s.id]?.score ? Number(progressDraft[s.id].score) : undefined,
    }));
    try {
      await api.post("/progress", { moduleId: selectedModuleId, records });
      setProgressMessage({ type: "success", text: "Progress saved." });
      load();
    } catch (err) {
      setProgressMessage({ type: "error", text: getErrorMessage(err, "Could not save progress") });
    }
  };

  if (!cohort) return <p className="text-slate-500">Loading...</p>;

  return (
    <div className="space-y-6">
      <div>
        <Link to={`/admin/programmes/${cohort.programmeId}`} className="text-sm text-slate-500 hover:underline">
          &larr; Back to {cohort.programme?.name ?? "programme"}
        </Link>
        <h1 className="text-2xl font-semibold text-slate-900">{cohort.name}</h1>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      {stats && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-lg bg-white p-5 shadow">
            <p className="text-sm text-slate-500">Students</p>
            <p className="text-2xl font-semibold text-slate-900">{stats.studentCount}</p>
          </div>
          <div className="rounded-lg bg-white p-5 shadow">
            <p className="text-sm text-slate-500">Completion rate</p>
            <p className="text-2xl font-semibold text-slate-900">
              {Math.round(stats.completionRate * 100)}%
            </p>
          </div>
          <div className="rounded-lg bg-white p-5 shadow">
            <p className="text-sm text-slate-500">Attendance rate</p>
            <p className="text-2xl font-semibold text-slate-900">
              {stats.attendanceRate === null ? "—" : `${Math.round(stats.attendanceRate * 100)}%`}
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Students */}
        <div className="rounded-lg bg-white p-5 shadow">
          <h2 className="mb-3 text-lg font-semibold text-slate-900">Students ({students.length})</h2>
          <ul className="mb-4 max-h-56 divide-y overflow-y-auto">
            {students.map((s) => (
              <li key={s.id} className="flex items-center justify-between py-2 text-sm">
                <span>
                  {s.firstName} {s.lastName}
                  {s.user && <span className="ml-2 text-xs text-green-600">(portal access)</span>}
                </span>
                <button onClick={() => removeStudent(s.id)} className="text-xs text-red-600 hover:underline">
                  Remove
                </button>
              </li>
            ))}
            {students.length === 0 && <li className="py-2 text-sm text-slate-500">No students yet.</li>}
          </ul>

          <form onSubmit={addStudent} className="space-y-2 border-t pt-3">
            <div className="flex gap-2">
              <input
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="First name"
                required
                className="w-1/2 rounded border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="Last name"
                required
                className="w-1/2 rounded border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email (optional)"
              type="email"
              className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
            />
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={createLogin}
                onChange={(e) => setCreateLogin(e.target.checked)}
              />
              Create student portal login
            </label>
            {createLogin && (
              <input
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password (min 6 chars)"
                type="password"
                className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
              />
            )}
            <button className="w-full rounded bg-slate-900 py-2 text-sm font-medium text-white hover:bg-slate-800">
              Add student
            </button>
          </form>

          <form onSubmit={importCsv} className="mt-4 space-y-2 border-t pt-3">
            <label className="block text-sm font-medium text-slate-700">
              Bulk import (CSV: firstName,lastName,email,phone)
            </label>
            <textarea
              value={csv}
              onChange={(e) => setCsv(e.target.value)}
              rows={3}
              placeholder={"firstName,lastName,email,phone\nJohn,Doe,john@example.com,"}
              className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
            />
            <button className="w-full rounded bg-slate-200 py-2 text-sm font-medium text-slate-800 hover:bg-slate-300">
              Import CSV
            </button>
            {importResult && <p className="text-xs text-slate-600">{importResult}</p>}
          </form>
        </div>

        {/* Sessions + Attendance */}
        <div className="rounded-lg bg-white p-5 shadow">
          <h2 className="mb-3 text-lg font-semibold text-slate-900">Sessions</h2>
          <form onSubmit={addSession} className="mb-4 flex gap-2">
            <input
              type="date"
              value={sessionDate}
              onChange={(e) => setSessionDate(e.target.value)}
              required
              className="rounded border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              value={sessionTopic}
              onChange={(e) => setSessionTopic(e.target.value)}
              placeholder="Topic (optional)"
              className="flex-1 rounded border border-slate-300 px-3 py-2 text-sm"
            />
            <button className="rounded bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800">
              Add
            </button>
          </form>

          <h3 className="mb-2 text-sm font-semibold text-slate-700">Take attendance</h3>
          {sessions.length > 0 && (
            <ul className="mb-3 max-h-28 divide-y overflow-y-auto rounded border border-slate-100 text-xs">
              {sessions.map((s) => (
                <li key={s.id} className="flex items-center justify-between px-2 py-1">
                  <span>
                    {new Date(s.date).toLocaleDateString()} {s.topic ? `- ${s.topic}` : ""}
                  </span>
                  <button onClick={() => removeSession(s.id)} className="text-red-600 hover:underline">
                    Delete
                  </button>
                </li>
              ))}
            </ul>
          )}
          <select
            value={selectedSessionId}
            onChange={(e) => setSelectedSessionId(e.target.value)}
            className="mb-3 w-full rounded border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="">Select a session...</option>
            {sessions.map((s) => (
              <option key={s.id} value={s.id}>
                {new Date(s.date).toLocaleDateString()} {s.topic ? `- ${s.topic}` : ""}
              </option>
            ))}
          </select>

          {selectedSessionId && (
            <form onSubmit={submitAttendance} className="space-y-2">
              <ul className="max-h-48 divide-y overflow-y-auto">
                {students.map((s) => (
                  <li key={s.id} className="flex items-center justify-between py-1.5 text-sm">
                    <span>
                      {s.firstName} {s.lastName}
                    </span>
                    <select
                      value={attendanceDraft[s.id] ?? "PRESENT"}
                      onChange={(e) =>
                        setAttendanceDraft((d) => ({
                          ...d,
                          [s.id]: e.target.value as AttendanceStatus,
                        }))
                      }
                      className="rounded border border-slate-300 px-2 py-1 text-xs"
                    >
                      {attendanceOptions.map((o) => (
                        <option key={o} value={o}>
                          {o}
                        </option>
                      ))}
                    </select>
                  </li>
                ))}
              </ul>
              <button className="w-full rounded bg-slate-900 py-2 text-sm font-medium text-white hover:bg-slate-800">
                Save attendance
              </button>
              {attendanceMessage && (
                <p className={`text-sm ${attendanceMessage.type === "success" ? "text-green-600" : "text-red-600"}`}>
                  {attendanceMessage.text}
                </p>
              )}
            </form>
          )}
        </div>
      </div>

      {/* Progress */}
      <div className="rounded-lg bg-white p-5 shadow">
        <h2 className="mb-3 text-lg font-semibold text-slate-900">Mark module progress</h2>
        <select
          value={selectedModuleId}
          onChange={(e) => setSelectedModuleId(e.target.value)}
          className="mb-3 w-full max-w-sm rounded border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">Select a module...</option>
          {modules.map((m) => (
            <option key={m.id} value={m.id}>
              {m.title}
            </option>
          ))}
        </select>

        {selectedModuleId && (
          <form onSubmit={submitProgress} className="space-y-2">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b text-slate-500">
                  <th className="py-2">Student</th>
                  <th className="py-2">Status</th>
                  <th className="py-2">Score</th>
                </tr>
              </thead>
              <tbody>
                {students.map((s) => (
                  <tr key={s.id} className="border-b last:border-0">
                    <td className="py-2">
                      {s.firstName} {s.lastName}
                    </td>
                    <td className="py-2">
                      <select
                        value={progressDraft[s.id]?.status ?? "NOT_STARTED"}
                        onChange={(e) =>
                          setProgressDraft((d) => ({
                            ...d,
                            [s.id]: {
                              status: e.target.value as ProgressStatus,
                              score: d[s.id]?.score ?? "",
                            },
                          }))
                        }
                        className="rounded border border-slate-300 px-2 py-1 text-xs"
                      >
                        {progressOptions.map((o) => (
                          <option key={o} value={o}>
                            {o}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={progressDraft[s.id]?.score ?? ""}
                        onChange={(e) =>
                          setProgressDraft((d) => ({
                            ...d,
                            [s.id]: {
                              status: d[s.id]?.status ?? "NOT_STARTED",
                              score: e.target.value,
                            },
                          }))
                        }
                        className="w-20 rounded border border-slate-300 px-2 py-1 text-xs"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <button className="rounded bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800">
              Save progress
            </button>
            {progressMessage && (
              <p className={`text-sm ${progressMessage.type === "success" ? "text-green-600" : "text-red-600"}`}>
                {progressMessage.text}
              </p>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
