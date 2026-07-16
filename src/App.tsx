import React from "react";
import { HashRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppDataProvider, useAppData } from "./contexts/AppDataContext";
import { AppShell } from "./components/layout/AppShell";
import { HomePage } from "./pages/HomePage";
import { TeamPage } from "./pages/TeamPage";
import { TasksPage } from "./pages/TasksPage";
/* Страницы спрятаны из меню, код сохранён */
import { ProfilePage } from "./pages/ProfilePage";
import { AvailabilityPage } from "./pages/AvailabilityPage";
import { SchedulePage } from "./pages/SchedulePage";

function RootRoutes() {
  const { loading } = useAppData();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-[var(--twp-muted)] bg-[var(--twp-bg)]">
        Загрузка…
      </div>
    );
  }

  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<HomePage />} />
        <Route path="team" element={<TeamPage />} />
        <Route path="tasks" element={<TasksPage />} />
        {/* Старые маршруты — не в навигации */}
        <Route path="profile" element={<ProfilePage />} />
        <Route path="availability" element={<AvailabilityPage />} />
        <Route path="schedule" element={<SchedulePage />} />
        <Route path="workload" element={<Navigate to="/" replace />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <HashRouter>
      <AppDataProvider>
        <RootRoutes />
      </AppDataProvider>
    </HashRouter>
  );
}
