import { Link, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export function Layout() {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-slate-900 text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Link to={user?.role === "ADMIN" ? "/admin" : "/portal"} className="text-lg font-semibold">
            Tech Tracking System
          </Link>
          {user && (
            <div className="flex items-center gap-4 text-sm">
              <span className="text-slate-300">
                {user.email} &middot; {user.role}
              </span>
              <button
                onClick={logout}
                className="rounded bg-slate-700 px-3 py-1.5 hover:bg-slate-600"
              >
                Log out
              </button>
            </div>
          )}
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
