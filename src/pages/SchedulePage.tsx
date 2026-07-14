import React, { useMemo, useState } from "react";
import { useAppData } from "../contexts/AppDataContext";
import { Card } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { SidebarCalendar } from "../components/layout/SidebarCalendar";
import { addDays, formatISODate, parseISODate, startOfWeekMonday } from "../lib/date";
import { TASK_PRIORITY_LABELS, TASK_STATUS_LABELS, type TaskWithAssignees } from "../lib/types";
import { TaskDialog } from "../components/tasks/TaskDialog";

export function SchedulePage() {
  const { tasks, profiles } = useAppData();
  const [viewMode, setViewMode] = useState<"day" | "week">("day");
  const [selectedDateISO, setSelectedDateISO] = useState(formatISODate(new Date()));
  const [employeeId, setEmployeeId] = useState<string>("all");
  const [editing, setEditing] = useState<TaskWithAssignees | null>(null);
  const [open, setOpen] = useState(false);

  const datesWithTasks = useMemo(() => {
    const set = new Set<string>();
    for (const t of tasks) {
      if (t.scheduled_date) set.add(t.scheduled_date);
    }
    return set;
  }, [tasks]);

  const weekDates = useMemo(() => {
    const start = startOfWeekMonday(parseISODate(selectedDateISO));
    return Array.from({ length: 7 }, (_, i) => formatISODate(addDays(start, i)));
  }, [selectedDateISO]);

  const visibleDates = viewMode === "day" ? [selectedDateISO] : weekDates;

  function tasksForDate(dateISO: string) {
    return tasks
      .filter((t) => {
        if (t.scheduled_date !== dateISO) return false;
        if (employeeId !== "all" && !t.assignee_ids.includes(employeeId)) return false;
        return t.status !== "cancelled";
      })
      .sort((a, b) => (a.scheduled_start ?? "").localeCompare(b.scheduled_start ?? ""));
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Расписание</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Рабочие задачи сотрудников по дням и неделям
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[240px_1fr]">
        <SidebarCalendar
          selectedDateISO={selectedDateISO}
          onSelectDate={setSelectedDateISO}
          datesWithMeetings={datesWithTasks}
        />

        <div className="space-y-3">
          <div className="flex flex-wrap gap-2 items-center">
            <Button
              type="button"
              size="sm"
              variant={viewMode === "day" ? "primary" : "secondary"}
              onClick={() => setViewMode("day")}
            >
              День
            </Button>
            <Button
              type="button"
              size="sm"
              variant={viewMode === "week" ? "primary" : "secondary"}
              onClick={() => setViewMode("week")}
            >
              Неделя
            </Button>
            <select
              className="form-control h-9 rounded-xl px-3 text-sm"
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
            >
              <option value="all">Все сотрудники</option>
              {profiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.display_name}
                </option>
              ))}
            </select>
            <Button
              type="button"
              size="sm"
              onClick={() => {
                setEditing(null);
                setOpen(true);
              }}
            >
              + Задача
            </Button>
          </div>

          <div className={viewMode === "week" ? "grid gap-3 md:grid-cols-2 xl:grid-cols-3" : "space-y-3"}>
            {visibleDates.map((dateISO) => {
              const list = tasksForDate(dateISO);
              const title = parseISODate(dateISO).toLocaleDateString("ru-RU", {
                weekday: "short",
                day: "numeric",
                month: "short",
              });
              return (
                <Card key={dateISO} className="p-4 space-y-2">
                  <div className="font-semibold capitalize">{title}</div>
                  {list.length === 0 ? (
                    <div className="text-sm text-slate-500">Нет задач</div>
                  ) : (
                    list.map((t) => {
                      const names = t.assignee_ids
                        .map((id) => profiles.find((p) => p.id === id)?.display_name)
                        .filter(Boolean)
                        .join(", ");
                      return (
                        <button
                          key={t.id}
                          type="button"
                          className="w-full text-left rounded-xl ring-1 ring-slate-200/70 dark:ring-slate-700 px-3 py-2 hover:bg-slate-50 dark:hover:bg-slate-800/60"
                          onClick={() => {
                            setEditing(t);
                            setOpen(true);
                          }}
                        >
                          <div className="text-xs text-slate-500">
                            {t.scheduled_start && t.scheduled_end
                              ? `${t.scheduled_start.slice(0, 5)}–${t.scheduled_end.slice(0, 5)}`
                              : "без времени"}
                          </div>
                          <div className="font-medium">{t.title}</div>
                          <div className="text-sm text-slate-600 dark:text-slate-300 truncate">
                            {names || "—"} · {TASK_STATUS_LABELS[t.status]} ·{" "}
                            {TASK_PRIORITY_LABELS[t.priority]}
                          </div>
                        </button>
                      );
                    })
                  )}
                </Card>
              );
            })}
          </div>
        </div>
      </div>

      <TaskDialog open={open} onOpenChange={setOpen} task={editing} />
    </div>
  );
}
