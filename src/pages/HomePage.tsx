import React from "react";
import { Link } from "react-router-dom";
import { useAppData } from "../contexts/AppDataContext";
import { Card } from "../components/ui/card";
import { formatISODate } from "../lib/date";
import { ACTIVE_TASK_STATUSES, TASK_STATUS_LABELS } from "../lib/types";
import { isWorkingOnDate, formatSlotsLabel, slotsForDay } from "../lib/availability";
import { AvatarCircle } from "../components/AvatarCircle";

export function HomePage() {
  const { profiles, tasks, slots } = useAppData();
  const today = formatISODate(new Date());

  const activeTasks = tasks.filter((t) => ACTIVE_TASK_STATUSES.includes(t.status));
  const workingToday = profiles.filter((p) => isWorkingOnDate(slots, p.id, today));
  const inProgress = activeTasks
    .filter((t) => t.status === "in_progress" || t.status === "review" || t.status === "planned")
    .slice(0, 8);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Главная</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Кто сегодня на связи и какие задачи в работе
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Card className="p-4">
          <div className="text-sm text-slate-500">В команде</div>
          <div className="mt-1 text-2xl font-semibold">{profiles.length}</div>
        </Card>
        <Card className="p-4">
          <div className="text-sm text-slate-500">Работают сегодня</div>
          <div className="mt-1 text-2xl font-semibold">{workingToday.length}</div>
        </Card>
        <Card className="p-4">
          <div className="text-sm text-slate-500">Задач в работе</div>
          <div className="mt-1 text-2xl font-semibold">{activeTasks.length}</div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-4 space-y-3">
          <div className="font-semibold">Кто работает сегодня</div>
          {workingToday.length === 0 ? (
            <Empty text="Пока никто не указал график на сегодня" />
          ) : (
            <ul className="space-y-2">
              {workingToday.map((p) => (
                <li key={p.id} className="flex items-center gap-3 text-sm">
                  <AvatarCircle name={p.display_name} url={p.avatar_url} size="sm" />
                  <div className="min-w-0">
                    <div className="font-medium truncate">{p.display_name}</div>
                    <div className="text-slate-500 truncate">
                      {formatSlotsLabel(slotsForDay(slots, p.id, today))}
                      {p.job_title ? ` · ${p.job_title}` : ""}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <Link to="/availability" className="text-sm text-blue-600 dark:text-blue-300">
            График команды →
          </Link>
        </Card>

        <Card className="p-4 space-y-3">
          <div className="font-semibold">Сейчас делают</div>
          {inProgress.length === 0 ? (
            <Empty text="Активных задач пока нет" />
          ) : (
            <ul className="space-y-2">
              {inProgress.map((t) => {
                const names = t.assignee_ids
                  .map((id) => profiles.find((p) => p.id === id)?.display_name)
                  .filter(Boolean)
                  .join(", ");
                return (
                  <li key={t.id} className="text-sm">
                    <div className="font-medium">{t.title}</div>
                    <div className="text-slate-500">
                      {TASK_STATUS_LABELS[t.status]}
                      {names ? ` · ${names}` : ""}
                      {t.scheduled_date || t.due_date
                        ? ` · ${t.scheduled_date || t.due_date}`
                        : ""}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          <Link to="/tasks" className="text-sm text-blue-600 dark:text-blue-300">
            Все задачи →
          </Link>
        </Card>
      </div>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return <div className="text-sm text-slate-500 py-2">{text}</div>;
}
