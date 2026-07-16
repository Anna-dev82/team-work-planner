import React, { useEffect, useMemo, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "../ui/dialog";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Textarea } from "../ui/textarea";
import { useAppData } from "../../contexts/AppDataContext";
import {
  TASK_PRIORITY_LABELS,
  TASK_STATUS_LABELS,
  type TaskPriority,
  type TaskStatus,
  type TaskWithAssignees,
} from "../../lib/types";
import { findTaskScheduleOverlaps } from "../../lib/taskConflicts";
import { canEditTaskFields, isAdminOrOwner } from "../../lib/permissions";
import { timeToMinutes } from "../../lib/time";
import { formatISODate } from "../../lib/date";

export function TaskDialog({
  open,
  onOpenChange,
  task,
  presetAssigneeId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  task: TaskWithAssignees | null;
  /** При создании задачи — сразу назначить на этого сотрудника */
  presetAssigneeId?: string;
}) {
  const { profiles, tasks, comments, currentProfile, upsertTask, addComment, showToast } =
    useAppData();

  const canEdit = Boolean(
    currentProfile &&
      canEditTaskFields({
        role: currentProfile.role,
        profileId: currentProfile.id,
        createdBy: task ? task.created_by : currentProfile.id,
      }),
  );

  const isAdmin = isAdminOrOwner(currentProfile?.role);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<TaskStatus>("new");
  const [priority, setPriority] = useState<TaskPriority>("normal");
  const [date, setDate] = useState("");
  const [timeStart, setTimeStart] = useState("");
  const [timeEnd, setTimeEnd] = useState("");
  const [assigneeIds, setAssigneeIds] = useState<string[]>([]);
  const [comment, setComment] = useState("");
  const [warn, setWarn] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    const oneDate = task?.scheduled_date || task?.due_date || formatISODate(new Date());
    setTitle(task?.title ?? "");
    setDescription(task?.description ?? "");
    setStatus(task?.status ?? "new");
    setPriority(task?.priority ?? "normal");
    setDate(oneDate);
    setTimeStart(task?.scheduled_start?.slice(0, 5) ?? "");
    setTimeEnd(task?.scheduled_end?.slice(0, 5) ?? "");
    setAssigneeIds(
      task?.assignee_ids?.length
        ? task.assignee_ids
        : presetAssigneeId
          ? [presetAssigneeId]
          : currentProfile
            ? [currentProfile.id]
            : [],
    );
    setComment("");
    setWarn(null);
    setSaving(false);
  }, [open, task, currentProfile, presetAssigneeId]);

  const taskComments = useMemo(
    () => (task ? comments.filter((c) => c.task_id === task.id) : []),
    [comments, task],
  );

  function toggleAssignee(id: string) {
    if (!isAdmin) return;
    setAssigneeIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  async function onSave() {
    if (!currentProfile) {
      showToast("Выберите пользователя в шапке");
      return;
    }
    if (!canEdit) {
      showToast("Недостаточно прав для сохранения");
      return;
    }
    if (!title.trim()) {
      showToast("Укажите название");
      return;
    }
    if (timeStart && timeEnd && timeToMinutes(timeEnd) <= timeToMinutes(timeStart)) {
      showToast("Время «До» должно быть позже «С»");
      return;
    }

    const day = date || null;

    if (day && timeStart && timeEnd) {
      const overlaps = assigneeIds.flatMap((pid) =>
        findTaskScheduleOverlaps({
          tasks,
          profileId: pid,
          dateISO: day,
          startTime: timeStart,
          endTime: timeEnd,
          excludeTaskId: task?.id,
        }).map(
          (t) =>
            `${profiles.find((p) => p.id === pid)?.display_name}: пересечение с «${t.title}»`,
        ),
      );
      if (overlaps.length) setWarn(overlaps.join("; "));
      else setWarn(null);
    } else {
      setWarn(null);
    }

    setSaving(true);
    try {
      const res = await upsertTask({
        id: task?.id,
        title: title.trim(),
        description: description.trim() || null,
        department: task?.department ?? null,
        status,
        priority,
        // Одна дата для карточки и расписания
        due_date: day,
        scheduled_date: day,
        start_date: day,
        scheduled_start: timeStart || null,
        scheduled_end: timeEnd || null,
        materials: task?.materials ?? null,
        links: task?.links ?? [],
        assignee_ids: assigneeIds.length ? assigneeIds : [currentProfile.id],
        created_at: task?.created_at,
        created_by: task?.created_by,
      });
      if (!res.ok) {
        showToast(res.message ?? "Не удалось сохранить");
        return;
      }
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-hidden flex flex-col p-0">
        <div className="p-6 pb-3">
          <DialogHeader>
            <DialogTitle>{task ? "Задача" : "Новая задача"}</DialogTitle>
          </DialogHeader>
        </div>

        <div className="flex-1 overflow-y-auto px-6 space-y-3 pb-3">
          <div>
            <Label htmlFor="task-title">Название</Label>
            <Input
              id="task-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              disabled={Boolean(task) && !canEdit}
              placeholder="Что нужно сделать"
              autoFocus={!task}
            />
          </div>

          <div>
            <Label htmlFor="task-desc">Описание</Label>
            <Textarea
              id="task-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              disabled={Boolean(task) && !canEdit}
              placeholder="По желанию"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label>Статус</Label>
              <select
                className="form-control h-11 w-full rounded-lg px-4 text-sm"
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
              >
                {Object.entries(TASK_STATUS_LABELS).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label>Приоритет</Label>
              <select
                className="form-control h-11 w-full rounded-lg px-4 text-sm"
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                disabled={Boolean(task) && !canEdit}
              >
                {Object.entries(TASK_PRIORITY_LABELS).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <Label htmlFor="task-date">Дата</Label>
            <Input
              id="task-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              disabled={Boolean(task) && !canEdit}
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label htmlFor="task-from">Время с</Label>
              <Input
                id="task-from"
                type="time"
                value={timeStart}
                onChange={(e) => setTimeStart(e.target.value)}
                disabled={Boolean(task) && !canEdit}
              />
            </div>
            <div>
              <Label htmlFor="task-to">Время до</Label>
              <Input
                id="task-to"
                type="time"
                value={timeEnd}
                onChange={(e) => setTimeEnd(e.target.value)}
                disabled={Boolean(task) && !canEdit}
              />
            </div>
          </div>
          <p className="text-xs text-slate-500">Время не обязательно — только если нужно в расписании.</p>

          <div>
            <Label>Кто делает</Label>
            {isAdmin ? (
              <div className="mt-2 flex flex-wrap gap-2">
                {profiles.map((p) => {
                  const on = assigneeIds.includes(p.id);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      disabled={Boolean(task) && !canEdit}
                      onClick={() => toggleAssignee(p.id)}
                      className={
                        on
                          ? "rounded-lg bg-[var(--twp-accent)] text-[var(--twp-on-accent)] px-3 py-1 text-sm"
                          : "rounded-lg ring-1 ring-[var(--twp-line)] bg-[var(--twp-card)] text-[var(--twp-fg)] px-3 py-1 text-sm"
                      }
                    >
                      {p.display_name}
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                Задача только для вас:{" "}
                <span className="font-medium">{currentProfile?.display_name}</span>
              </p>
            )}
          </div>

          {warn ? (
            <div className="rounded-xl bg-amber-500/15 ring-1 ring-amber-500/30 px-3 py-2 text-sm">
              {warn}
            </div>
          ) : null}

          {task ? (
            <div className="border-t border-slate-200 dark:border-slate-800 pt-3 space-y-2">
              <div className="font-medium text-sm">Комментарии</div>
              {taskComments.length === 0 ? (
                <div className="text-sm text-slate-500">Пока нет</div>
              ) : (
                <ul className="space-y-2 max-h-36 overflow-auto">
                  {taskComments.map((c) => (
                    <li key={c.id} className="text-sm rounded-xl bg-slate-50 dark:bg-slate-800/50 px-3 py-2">
                      <div className="font-medium">
                        {profiles.find((p) => p.id === c.author_id)?.display_name ?? "Участник"}
                      </div>
                      <div>{c.content}</div>
                    </li>
                  ))}
                </ul>
              )}
              <div className="flex gap-2">
                <Input
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Комментарий"
                />
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    void addComment(task.id, comment).then(() => setComment(""));
                  }}
                >
                  Отправить
                </Button>
              </div>
            </div>
          ) : null}
        </div>

        <div className="border-t border-[var(--twp-line)] p-4 flex gap-2 justify-end bg-[var(--twp-card)]">
          <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>
            Отмена
          </Button>
          <Button type="button" disabled={!canEdit || saving} onClick={() => void onSave()}>
            {saving ? "Сохранение…" : "Сохранить"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
