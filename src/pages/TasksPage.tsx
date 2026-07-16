import React, { useMemo, useState } from "react";
import { useAppData } from "../contexts/AppDataContext";
import { TASK_STATUS_LABELS, type TaskWithAssignees } from "../lib/types";
import { canCreateTask } from "../lib/permissions";
import { TaskDialog } from "../components/tasks/TaskDialog";
import { StatusLabel } from "../components/StatusLabel";
import { SidebarCalendar } from "../components/layout/SidebarCalendar";
import { formatISODate } from "../lib/date";

type Scope = "mine" | "all";

function formatTaskDate(iso: string | null | undefined): string {
  if (!iso) return "Без даты";
  try {
    return new Date(iso + "T12:00:00").toLocaleDateString("ru-RU", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

export function TasksPage() {
  const { tasks, profiles, currentProfile } = useAppData();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<TaskWithAssignees | null>(null);
  const [selectedDateISO, setSelectedDateISO] = useState(formatISODate(new Date()));
  const [scope, setScope] = useState<Scope>("mine");

  const filterProfileId = scope === "mine" ? currentProfile?.id ?? null : null;

  const personTasks = useMemo(() => {
    let list = [...tasks];
    if (filterProfileId) {
      list = list.filter((t) => t.assignee_ids.includes(filterProfileId));
    }
    return list.sort((a, b) => {
      const da = a.scheduled_date || a.due_date || "";
      const db = b.scheduled_date || b.due_date || "";
      if (da !== db) return da.localeCompare(db);
      return (b.updated_at || "").localeCompare(a.updated_at || "");
    });
  }, [tasks, filterProfileId]);

  const datesWithTasks = useMemo(() => {
    const set = new Set<string>();
    for (const t of personTasks) {
      const d = t.scheduled_date || t.due_date;
      if (d) set.add(d);
    }
    return set;
  }, [personTasks]);

  const dayTasks = useMemo(
    () =>
      personTasks.filter((t) => {
        const d = t.scheduled_date || t.due_date;
        return d === selectedDateISO;
      }),
    [personTasks, selectedDateISO],
  );

  const undated = useMemo(
    () => personTasks.filter((t) => !(t.scheduled_date || t.due_date)),
    [personTasks],
  );

  const canCreate = canCreateTask(currentProfile?.id);

  function openCreate() {
    setEditing(null);
    setDialogOpen(true);
  }

  function openEdit(task: TaskWithAssignees) {
    setEditing(task);
    setDialogOpen(true);
  }

  const dayTitle = new Date(selectedDateISO + "T12:00:00").toLocaleDateString("ru-RU", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  return (
    <div>
      <header className="mb-8 sm:mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight">Задачи</h2>
          <p className="mt-2 text-[var(--twp-muted)]">
            {scope === "mine" && currentProfile
              ? `Задачи: ${currentProfile.display_name}`
              : "Все задачи"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            className={`text-sm pb-0.5 border-b ${
              scope === "mine"
                ? "text-[var(--twp-fg)] border-[var(--twp-fg)]"
                : "text-[var(--twp-muted)] border-transparent"
            }`}
            onClick={() => setScope("mine")}
          >
            Мои
          </button>
          <button
            type="button"
            className={`text-sm pb-0.5 border-b ${
              scope === "all"
                ? "text-[var(--twp-fg)] border-[var(--twp-fg)]"
                : "text-[var(--twp-muted)] border-transparent"
            }`}
            onClick={() => setScope("all")}
          >
            Все
          </button>
          {canCreate ? (
            <button
              type="button"
              onClick={openCreate}
              className="rounded-lg bg-[var(--twp-accent)] px-4 py-2.5 text-base font-medium text-[var(--twp-on-accent)] hover:bg-[var(--twp-accent-hover)]"
            >
              + Задача
            </button>
          ) : null}
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        <SidebarCalendar
          selectedDateISO={selectedDateISO}
          onSelectDate={setSelectedDateISO}
          datesWithMeetings={datesWithTasks}
        />

        <div>
          <div className="mb-5 capitalize text-sm text-[var(--twp-muted)]">{dayTitle}</div>

          {dayTasks.length === 0 ? (
            <p className="text-[var(--twp-muted)] py-10">На этот день задач нет</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {dayTasks.map((t) => (
                <TaskCard
                  key={t.id}
                  task={t}
                  profiles={profiles}
                  showAssignee={scope === "all"}
                  onOpen={() => openEdit(t)}
                />
              ))}
            </div>
          )}

          {undated.length > 0 ? (
            <div className="mt-10">
              <div className="mb-4 text-sm text-[var(--twp-muted)]">Без даты</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {undated.map((t) => (
                  <TaskCard
                    key={t.id}
                    task={t}
                    profiles={profiles}
                    showAssignee={scope === "all"}
                    onOpen={() => openEdit(t)}
                  />
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </div>

      <TaskDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        task={editing}
        presetAssigneeId={editing ? undefined : currentProfile?.id}
      />
    </div>
  );
}

function TaskCard({
  task,
  profiles,
  showAssignee,
  onOpen,
}: {
  task: TaskWithAssignees;
  profiles: { id: string; display_name: string }[];
  showAssignee: boolean;
  onOpen: () => void;
}) {
  const names = task.assignee_ids
    .map((id) => profiles.find((p) => p.id === id)?.display_name)
    .filter(Boolean)
    .join(", ");
  const due = task.scheduled_date || task.due_date;
  const dateLabel = formatTaskDate(due);
  const time =
    task.scheduled_start && task.scheduled_end
      ? `${task.scheduled_start.slice(0, 5)}–${task.scheduled_end.slice(0, 5)}`
      : null;

  return (
    <button
      type="button"
      onClick={onOpen}
      className="h-full w-full text-left rounded-2xl border border-[var(--twp-line)] bg-[var(--twp-card)] p-5 transition hover:border-[var(--twp-accent)]/35"
    >
      <div className="text-lg sm:text-xl font-medium tracking-tight">{task.title}</div>
      <div className="mt-2 text-sm text-[var(--twp-muted)]">
        {showAssignee ? (
          <>
            {names || "Без исполнителя"}
            {" · "}
          </>
        ) : null}
        {dateLabel}
        {time ? ` · ${time}` : null}
      </div>
      <div className="mt-3">
        <StatusLabel status={task.status} />
      </div>
      <span className="sr-only">{TASK_STATUS_LABELS[task.status]}</span>
    </button>
  );
}
