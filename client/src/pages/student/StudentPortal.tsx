import { useEffect, useState } from "react";
import { api } from "../../api/client";
import type { StudentDashboard } from "../../types";

const statusStyles: Record<string, string> = {
  NOT_STARTED: "bg-gray-100 text-gray-700",
  IN_PROGRESS: "bg-amber-100 text-amber-800",
  COMPLETED: "bg-green-100 text-green-800",
  PRESENT: "bg-green-100 text-green-800",
  LATE: "bg-amber-100 text-amber-800",
  ABSENT: "bg-red-100 text-red-800",
  EXCUSED: "bg-blue-100 text-blue-800",
};

function Pill({ label }: { label: string }) {
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusStyles[label] ?? "bg-gray-100 text-gray-700"}`}>
      {label.replace("_", " ")}
    </span>
  );
}

export function StudentPortal() {
  const [data, setData] = useState<StudentDashboard | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<StudentDashboard>("/me")
      .then((res) => setData(res.data))
      .catch(() => setError("Could not load your dashboard. Please contact your administrator."));
  }, []);

  if (error) return <p className="text-red-600">{error}</p>;
  if (!data) return <p className="text-slate-500">Loading your dashboard...</p>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">
          Welcome, {data.student.firstName}!
        </h1>
        <p className="text-slate-500">
          {data.programme.name} &middot; {data.cohort.name}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-lg bg-white p-5 shadow">
          <p className="text-sm text-slate-500">Course completion</p>
          <p className="mt-1 text-3xl font-semibold text-slate-900">
            {Math.round(data.completionRate * 100)}%
          </p>
          <div className="mt-3 h-2 w-full rounded-full bg-gray-200">
            <div
              className="h-2 rounded-full bg-green-500"
              style={{ width: `${Math.round(data.completionRate * 100)}%` }}
            />
          </div>
        </div>
        <div className="rounded-lg bg-white p-5 shadow">
          <p className="text-sm text-slate-500">Attendance rate</p>
          <p className="mt-1 text-3xl font-semibold text-slate-900">
            {data.attendanceRate === null ? "—" : `${Math.round(data.attendanceRate * 100)}%`}
          </p>
        </div>
      </div>

      <div className="rounded-lg bg-white p-5 shadow">
        <h2 className="mb-3 text-lg font-semibold text-slate-900">Your modules</h2>
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b text-slate-500">
              <th className="py-2">Module</th>
              <th className="py-2">Status</th>
              <th className="py-2">Score</th>
            </tr>
          </thead>
          <tbody>
            {data.moduleProgress.map((m) => (
              <tr key={m.module.id} className="border-b last:border-0">
                <td className="py-2">{m.module.title}</td>
                <td className="py-2">
                  <Pill label={m.status} />
                </td>
                <td className="py-2">{m.score ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="rounded-lg bg-white p-5 shadow">
        <h2 className="mb-3 text-lg font-semibold text-slate-900">Attendance history</h2>
        {data.attendance.length === 0 ? (
          <p className="text-sm text-slate-500">No attendance recorded yet.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b text-slate-500">
                <th className="py-2">Date</th>
                <th className="py-2">Topic</th>
                <th className="py-2">Status</th>
              </tr>
            </thead>
            <tbody>
              {data.attendance.map((a) => (
                <tr key={a.id} className="border-b last:border-0">
                  <td className="py-2">{new Date(a.date).toLocaleDateString()}</td>
                  <td className="py-2">{a.topic ?? "—"}</td>
                  <td className="py-2">
                    <Pill label={a.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
