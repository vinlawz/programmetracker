import { useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../../api/client";
import { getErrorMessage } from "../../api/errors";
import type { Programme } from "../../types";

export function ProgrammeDetail() {
  const { programmeId } = useParams();
  const [programme, setProgramme] = useState<Programme | null>(null);
  const [moduleTitle, setModuleTitle] = useState("");
  const [cohortName, setCohortName] = useState("");
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    if (!programmeId) return;
    api.get<Programme>(`/programmes/${programmeId}`).then((res) => setProgramme(res.data));
  };

  useEffect(load, [programmeId]);

  const addModule = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await api.post("/modules", {
        title: moduleTitle,
        programmeId,
        order: (programme?.modules?.length ?? 0) + 1,
      });
      setModuleTitle("");
      load();
    } catch (err) {
      setError(getErrorMessage(err, "Could not add module"));
    }
  };

  const removeModule = async (id: string) => {
    if (!confirm("Delete this module? This also removes related progress records.")) return;
    setError(null);
    try {
      await api.delete(`/modules/${id}`);
      load();
    } catch (err) {
      setError(getErrorMessage(err, "Could not delete module"));
    }
  };

  const addCohort = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await api.post("/cohorts", { name: cohortName, programmeId });
      setCohortName("");
      load();
    } catch (err) {
      setError(getErrorMessage(err, "Could not add cohort"));
    }
  };

  const removeCohort = async (id: string) => {
    if (!confirm("Delete this cohort? This also removes its students, sessions, attendance, and progress records.")) return;
    setError(null);
    try {
      await api.delete(`/cohorts/${id}`);
      load();
    } catch (err) {
      setError(getErrorMessage(err, "Could not delete cohort"));
    }
  };

  if (!programme) return <p className="text-slate-500">Loading...</p>;

  return (
    <div className="space-y-6">
      <div>
        <Link to="/admin" className="text-sm text-slate-500 hover:underline">
          &larr; Back to programmes
        </Link>
        <h1 className="text-2xl font-semibold text-slate-900">{programme.name}</h1>
        {programme.description && <p className="text-slate-500">{programme.description}</p>}
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-lg bg-white p-5 shadow">
          <h2 className="mb-3 text-lg font-semibold text-slate-900">Modules</h2>
          <ul className="mb-4 divide-y">
            {programme.modules?.map((m) => (
              <li key={m.id} className="flex items-center justify-between py-2 text-sm">
                <span>
                  {m.order}. {m.title}
                </span>
                <button
                  onClick={() => removeModule(m.id)}
                  className="text-xs text-red-600 hover:underline"
                >
                  Remove
                </button>
              </li>
            ))}
            {(programme.modules?.length ?? 0) === 0 && (
              <li className="py-2 text-sm text-slate-500">No modules yet.</li>
            )}
          </ul>
          <form onSubmit={addModule} className="flex gap-2">
            <input
              value={moduleTitle}
              onChange={(e) => setModuleTitle(e.target.value)}
              placeholder="Module title"
              required
              className="flex-1 rounded border border-slate-300 px-3 py-2 text-sm"
            />
            <button className="rounded bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800">
              Add
            </button>
          </form>
        </div>

        <div className="rounded-lg bg-white p-5 shadow">
          <h2 className="mb-3 text-lg font-semibold text-slate-900">Cohorts</h2>
          <ul className="mb-4 divide-y">
            {programme.cohorts?.map((c) => (
              <li key={c.id} className="flex items-center justify-between py-2 text-sm">
                <Link to={`/admin/cohorts/${c.id}`} className="text-slate-900 hover:underline">
                  {c.name}
                </Link>
                <button
                  onClick={() => removeCohort(c.id)}
                  className="text-xs text-red-600 hover:underline"
                >
                  Delete
                </button>
              </li>
            ))}
            {(programme.cohorts?.length ?? 0) === 0 && (
              <li className="py-2 text-sm text-slate-500">No cohorts yet.</li>
            )}
          </ul>
          <form onSubmit={addCohort} className="flex gap-2">
            <input
              value={cohortName}
              onChange={(e) => setCohortName(e.target.value)}
              placeholder="Cohort name"
              required
              className="flex-1 rounded border border-slate-300 px-3 py-2 text-sm"
            />
            <button className="rounded bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800">
              Add
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
