import React from "react";
import { NavLink, Outlet } from "react-router-dom";
import { useAppData } from "../../contexts/AppDataContext";
import { cn } from "../../lib/utils";

const NAV = [
  { to: "/", label: "Главная", end: true },
  { to: "/team", label: "Команда", end: false },
  { to: "/tasks", label: "Задачи", end: false },
];

export function AppShell() {
  const { mode, theme, setTheme, currentProfile, profiles, setCurrentProfileId, toast } =
    useAppData();

  return (
    <div className="min-h-screen bg-[var(--twp-bg)] text-[var(--twp-fg)]">
      {mode === "demo" ? (
        <div className="border-b border-[var(--twp-line)] bg-[var(--twp-header)] px-4 py-2 text-center text-sm text-[var(--twp-muted)]">
          Демо без Supabase
        </div>
      ) : null}

      <header className="border-b border-[var(--twp-line)] bg-[var(--twp-header)]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-5 sm:py-6 space-y-5">
          {toast ? (
            <div className="text-sm text-[var(--twp-muted)]" role="status">
              {toast}
            </div>
          ) : null}

          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">Team Work Planner</h1>

            <div className="flex flex-wrap items-center gap-3">
              <select
                className="form-control h-10 rounded-lg border border-neutral-200 px-3 text-sm w-full sm:w-auto sm:max-w-[220px]"
                value={currentProfile?.id ?? ""}
                onChange={(e) => setCurrentProfileId(e.target.value)}
                aria-label="Текущий пользователь"
              >
                {profiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.display_name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="text-sm text-[var(--twp-muted)] hover:text-[var(--twp-fg)]"
                onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              >
                {theme === "dark" ? "Светлая" : "Тёмная"}
              </button>
            </div>
          </div>

          <nav className="flex gap-6 sm:gap-8 overflow-x-auto">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    "pb-1 text-sm tracking-wide whitespace-nowrap transition-colors border-b",
                    isActive
                      ? "text-[var(--twp-fg)] border-[var(--twp-fg)]"
                      : "text-[var(--twp-muted)] border-transparent hover:text-[var(--twp-fg)]",
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 sm:px-6 py-8 sm:py-10">
        <Outlet />
      </main>
    </div>
  );
}
