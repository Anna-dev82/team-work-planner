import React, { useMemo, useState } from "react";
import { useAppData } from "../contexts/AppDataContext";
import { Card } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import {
  TASK_PRIORITY_LABELS,
  TASK_STATUS_LABELS,
  type TaskPriority,
  type TaskStatus,
  type TaskWithAssignees,
} from "../lib/types";
import { canCreateTask, canDeleteTask } from "../lib/permissions";
import { TaskDialog } from "../components/tasks/TaskDialog";
import { formatISODate, parseISODate } from "../lib/date";
import { cn } from "../lib/utils";
import { SidebarCalendar } from "../components/layout/SidebarCalendar";

const BOARD_COLUMNS: TaskStatus[] = [
  "new",
  "planned",
  "in_progress",
  "review",
  "done",
  "deferred",
  "cancelled",
];

type ViewMode = "list" | "board" | "calendar" | "mine";

export function TasksPage() {
  const { tasks, profiles, currentProfile, deleteTask, updateTaskStatus } = useAppData();
  const [view, setView] = useState<ViewMode>("calendar");
  const [selectedDateISO, setSelectedDateISO] = useState(formatISODate(new Date()));
  const [assignee, setAssignee] = useState("all");
  const [status, setStatus] = useState("all");
  const [priority, setPriority] = useState("all");
  const [department, setDepartment] = useState("all");
  const [dueFilter, setDueFilter] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<TaskWithAssignees | null>(null);
  const today = formatISODate(new Date());

  const departments = useMemo(
    () => Array.from(new Set(tasks.map((t) => t.department).filter(Boolean) as string[])).sort(),
    [tasks],
  );

  const filtered = tasks.filter((t) => {
    if (view === "mine" && currentProfile && !t.assignee_ids.includes(currentProfile.id)) return false;
    if (assignee !== "all" && !t.assignee_ids.includes(assignee)) return false;
    if (status !== "all" && t.status !== status) return false;
    if (priority !== "all" && t.priority !== priority) return false;
    if (department !== "all" && t.department !== department) return false;
    if (dueFilter === "overdue") {
      const d = t.scheduled_date || t.due_date;
      if (!(d && d < today && t.status !== "done" && t.status !== "cancelled")) return false;
    }
    if (dueFilter === "today") {
      const d = t.scheduled_date || t.due_date;
      if (d !== today) return false;
    }
    if (dueFilter === "none" && (t.scheduled_date || t.due_date)) return false;
    return true;
  });

  const canCreate = canCreateTask(currentProfile?.id);

  function openCreate() {
    setEditing(null);
    setDialogOpen(true);
  }

  function openEdit(task: TaskWithAssignees) {
    setEditing(task);
    setDialogOpen(true);
  }

  function canRemove(task: TaskWithAssignees) {
    return canDeleteTask({
      role: currentProfile?.role,
      profileId: currentProfile?.id ?? null,
      createdBy: task.created_by,
    });
  }

  async function onDelete(task: TaskWithAssignees) {
    if (!window.confirm(`Удалить задачу «${task.title}»?`)) return;
    await deleteTask(task.id);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Задачи</h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Admin назначает кому угодно. Участник создаёт задачу только себе.
          </p>
        </div>
        {canCreate || currentProfile ? (
          <Button type="button" onClick={openCreate}>
            + Задача
          </Button>
        ) : null}
      </div>

      <div className="flex flex-wrap gap-2">
        {(
          [
            ["list", "Список"],
            ["board", "Доска"],
            ["calendar", "Календарь"],
            ["mine", "Мои"],
          ] as const
        ).map(([id, label]) => (
          <Button
            key={id}
            type="button"
            size="sm"
            variant={view === id ? "primary" : "secondary"}
            onClick={() => setView(id)}
          >
            {label}
          </Button>
        ))}
      </div>

      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
        <Select
          value={assignee}
          onChange={setAssignee}
          options={[
            { value: "all", label: "Все исполнители" },
            ...profiles.map((p) => ({ value: p.id, label: p.display_name })),
          ]}
        />
        <Select
          value={status}
          onChange={setStatus}
          options={[
            { value: "all", label: "Все статусы" },
            ...Object.entries(TASK_STATUS_LABELS).map(([value, label]) => ({ value, label })),
          ]}
        />
        <Select
          value={priority}
          onChange={setPriority}
          options={[
            { value: "all", label: "Все приоритеты" },
            ...Object.entries(TASK_PRIORITY_LABELS).map(([value, label]) => ({ value, label })),
          ]}
        />
        <Select
          value={dueFilter}
          onChange={setDueFilter}
          options={[
            { value: "all", label: "Любой срок" },
            { value: "today", label: "На сегодня" },
            { value: "overdue", label: "Просроченные" },
            { value: "none", label: "Без даты" },
          ]}
        />
        <Select
          value={department}
          onChange={setDepartment}
          options={[
            { value: "all", label: "Все направления" },
            ...departments.map((d) => ({ value: d, label: d })),
          ]}
        />
      </div>

      {view === "calendar" ? (
        <CalendarTasks
          tasks={filtered}
          profiles={profiles}
          selectedDateISO={selectedDateISO}
          onSelectDate={setSelectedDateISO}
          onOpen={openEdit}
        />
      ) : filtered.length === 0 ? (
        <Card className="p-8 text-center text-slate-500">Задач нет</Card>
      ) : view === "board" ? (
        <div className="grid gap-3 overflow-x-auto md:grid-cols-3 xl:grid-cols-4">
          {BOARD_COLUMNS.map((col) => {
            const colTasks = filtered.filter((t) => t.status === col);
            return (
              <div key={col} className="min-w-[220px] space-y-2">
                <div className="text-sm font-semibold px-1">
                  {TASK_STATUS_LABELS[col]} ({colTasks.length})
                </div>
                {colTasks.map((t) => (
                  <TaskCard
                    key={t.id}
                    task={t}
                    profiles={profiles}
                    onEdit={() => openEdit(t)}
                    onDelete={() => void onDelete(t)}
                    canDelete={canRemove(t)}
                    onStatus={(s) => void updateTaskStatus(t.id, s)}
                    compact
                  />
                ))}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((t) => (
            <TaskCard
              key={t.id}
              task={t}
              profiles={profiles}
              onEdit={() => openEdit(t)}
              onDelete={() => void onDelete(t)}
              canDelete={canRemove(t)}
              onStatus={(s) => void updateTaskStatus(t.id, s)}
            />
          ))}
        </div>
      )}

      <TaskDialog open={dialogOpen} onOpenChange={setDialogOpen} task={editing} />
    </div>
  );
}

function Select({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <select
      className="form-control h-11 rounded-2xl px-4 text-sm"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

function TaskCard({
  task,
  profiles,
  onEdit,
  onDelete,
  canDelete,
  onStatus,
  compact,
}: {
  task: TaskWithAssignees;
  profiles: { id: string; display_name: string }[];
  onEdit: () => void;
  onDelete: () => void;
  canDelete: boolean;
  onStatus: (s: TaskStatus) => void;
  compact?: boolean;
}) {
  const names = task.assignee_ids
    .map((id) => profiles.find((p) => p.id === id)?.display_name)
    .filter(Boolean)
    .join(", ");

  return (
    <Card className={cn("p-4 space-y-2", compact && "p-3")}>
      <div className="flex items-start justify-between gap-2">
        <button type="button" className="text-left font-medium hover:underline" onClick={onEdit}>
          {task.title}
        </button>
        <Badge
          className={
            task.priority === "urgent" || task.priority === "high"
              ? "bg-rose-500/15 text-rose-700 dark:text-rose-300"
              : undefined
          }
        >
          {TASK_PRIORITY_LABELS[task.priority as TaskPriority]}
        </Badge>
      </div>
      <div className="text-sm text-slate-500">
        {TASK_STATUS_LABELS[task.status]}
        {task.scheduled_date || task.due_date
          ? ` · ${(task.scheduled_date || task.due_date)}`
          : ""}
        {task.scheduled_start && task.scheduled_end
          ? ` · ${task.scheduled_start.slice(0, 5)}–${task.scheduled_end.slice(0, 5)}`
          : ""}
      </div>
      <div className="text-sm text-slate-600 dark:text-slate-300 truncate">
        {names || "Без исполнителя"}
      </div>
      <div className="flex flex-wrap gap-2">
        <select
          className="form-control h-9 rounded-xl px-2 text-xs"
          value={task.status}
          onChange={(e) => onStatus(e.target.value as TaskStatus)}
        >
          {Object.entries(TASK_STATUS_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <Button type="button" size="sm" variant="secondary" onClick={onEdit}>
          Открыть
        </Button>
        {canDelete ? (
          <Button type="button" size="sm" variant="danger" onClick={onDelete}>
            Удалить
          </Button>
        ) : null}
      </div>
    </Card>
  );
}

function CalendarTasks({
  tasks,
  profiles,
  selectedDateISO,
  onSelectDate,
  onOpen,
}: {
  tasks: TaskWithAssignees[];
  profiles: { id: string; display_name: string }[];
  selectedDateISO: string;
  onSelectDate: (iso: string) => void;
  onOpen: (t: TaskWithAssignees) => void;
}) {
  const datesWithTasks = useMemo(() => {
    const set = new Set<string>();
    for (const t of tasks) {
      const d = t.scheduled_date || t.due_date;
      if (d) set.add(d);
    }
    return set;
  }, [tasks]);

  const dayTasks = useMemo(
    () =>
      tasks
        .filter((t) => (t.scheduled_date || t.due_date) === selectedDateISO)
        .sort((a, b) => (a.scheduled_start ?? "").localeCompare(b.scheduled_start ?? "")),
    [tasks, selectedDateISO],
  );

  const dayTitle = parseISODate(selectedDateISO).toLocaleDateString("ru-RU", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  return (
    <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
      <SidebarCalendar
        selectedDateISO={selectedDateISO}
        onSelectDate={onSelectDate}
        datesWithMeetings={datesWithTasks}
      />
      <Card className="p-4 space-y-3">
        <div className="font-semibold capitalize">{dayTitle}</div>
        {dayTasks.length === 0 ? (
          <div className="text-sm text-slate-500 py-6 text-center">На этот день задач нет</div>
        ) : (
          <ul className="space-y-2">
            {dayTasks.map((t) => {
              const names = t.assignee_ids
                .map((id) => profiles.find((p) => p.id === id)?.display_name)
                .filter(Boolean)
                .join(", ");
              return (
                <li key={t.id}>
                  <button
                    type="button"
                    className="w-full text-left rounded-xl ring-1 ring-slate-200/70 dark:ring-slate-700 px-3 py-2 hover:bg-slate-50 dark:hover:bg-slate-800/60"
                    onClick={() => onOpen(t)}
                  >
                    <div className="text-xs text-slate-500">
                      {t.scheduled_start && t.scheduled_end
                        ? `${t.scheduled_start.slice(0, 5)}–${t.scheduled_end.slice(0, 5)}`
                        : "весь день"}{" "}
                      · {TASK_STATUS_LABELS[t.status]}
                    </div>
                    <div className="font-medium">{t.title}</div>
                    <div className="text-sm text-slate-500 truncate">{names || "Без исполнителя"}</div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
