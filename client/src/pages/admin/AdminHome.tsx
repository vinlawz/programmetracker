import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api/client";
import type { Programme } from "../../types";

export function AdminHome() {
  const [programmes, setProgrammes] = useState<Programme[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);

  const load = () => api.get<Programme[]>("/programmes").then((res) => setProgrammes(res.data));

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await api.post("/programmes", { name, description: description || undefined });
      setName("");
      setDescription("");
      load();
    } catch {
      setError("Could not create programme");
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-slate-900">Programmes</h1>

      <div className="rounded-lg bg-white p-5 shadow">
        <h2 className="mb-3 text-lg font-semibold text-slate-900">New programme</h2>
        <form onSubmit={handleCreate} className="flex flex-wrap items-end gap-3">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="rounded border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Description</label>
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="rounded border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <button className="rounded bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800">
            Add programme
          </button>
        </form>
        {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {programmes.map((p) => (
          <Link
            key={p.id}
            to={`/admin/programmes/${p.id}`}
            className="rounded-lg bg-white p-5 shadow transition hover:shadow-md"
          >
            <h3 className="text-lg font-semibold text-slate-900">{p.name}</h3>
            {p.description && <p className="mt-1 text-sm text-slate-500">{p.description}</p>}
            <p className="mt-3 text-sm text-slate-400">
              {p._count?.cohorts ?? 0} cohorts &middot; {p._count?.modules ?? 0} modules
            </p>
          </Link>
        ))}
        {programmes.length === 0 && (
          <p className="text-sm text-slate-500">No programmes yet - add one above.</p>
        )}
      </div>
    </div>
  );
}
