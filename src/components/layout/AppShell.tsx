import React from "react";
import { NavLink, Outlet } from "react-router-dom";
import { useAppData } from "../../contexts/AppDataContext";
import { Button } from "../ui/button";
import { cn } from "../../lib/utils";
import { NotificationsMenu } from "./NotificationsMenu";

const NAV = [
  { to: "/", label: "Главная", end: true },
  { to: "/team", label: "Команда" },
  { to: "/tasks", label: "Задачи" },
  { to: "/schedule", label: "Расписание" },
  { to: "/availability", label: "График" },
  { to: "/profile", label: "Профиль" },
];

export function AppShell() {
  const {
    mode,
    theme,
    setTheme,
    currentProfile,
    profiles,
    setCurrentProfileId,
    toast,
  } = useAppData();

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-slate-50 to-slate-100 text-slate-900 dark:from-slate-950 dark:via-slate-950 dark:to-slate-900 dark:text-slate-50">
      {mode === "demo" ? (
        <div className="bg-amber-500/15 text-amber-950 dark:text-amber-100 text-center text-sm px-4 py-2 ring-1 ring-inset ring-amber-500/30">
          Демо-режим (Supabase не подключён). Рабочие данные берутся только из Supabase при наличии .env.
        </div>
      ) : null}

      <header className="border-b border-slate-200/70 dark:border-slate-800/80 bg-white/70 dark:bg-slate-950/50 backdrop-blur sticky top-0 z-40">
        <div className="mx-auto max-w-6xl px-4 py-3 flex flex-col gap-3">
          {toast ? (
            <div className="rounded-2xl bg-blue-500/15 ring-1 ring-blue-500/25 px-4 py-2 text-sm" role="status">
              {toast}
            </div>
          ) : null}

          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <div className="text-xl font-semibold tracking-tight">Team Work Planner</div>
              <div className="text-sm text-slate-600 dark:text-slate-300">
                Планировщик небольшой команды
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <NotificationsMenu />
              <select
                className="form-control h-9 rounded-xl px-3 text-sm max-w-[220px]"
                value={currentProfile?.id ?? ""}
                onChange={(e) => setCurrentProfileId(e.target.value)}
                aria-label="Текущий пользователь"
              >
                {profiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.display_name} ({p.role})
                  </option>
                ))}
              </select>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              >
                {theme === "dark" ? "Светлая" : "Тёмная"}
              </Button>
            </div>
          </div>

          <nav className="flex gap-1 overflow-x-auto pb-1 -mx-1 px-1">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    "whitespace-nowrap rounded-xl px-3 py-2 text-sm transition",
                    isActive
                      ? "bg-blue-500 text-white"
                      : "text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800",
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
