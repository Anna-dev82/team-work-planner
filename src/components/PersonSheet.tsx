import React, { useEffect, useMemo, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "./ui/dialog";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { useAppData } from "../contexts/AppDataContext";
import {
  TASK_STATUS_LABELS,
  WEEKDAY_LABELS,
  type Profile,
  type TaskStatus,
  type TaskWithAssignees,
} from "../lib/types";
import { canEditOwnProfile, isAdminOrOwner } from "../lib/permissions";
import { pickCurrentTask } from "../lib/personWork";
import { createId } from "../lib/id";
import { timeToMinutes } from "../lib/time";
import { TaskDialog } from "./tasks/TaskDialog";

type DraftSlot = {
  key: string;
  weekday: number;
  start_time: string;
  end_time: string;
};

export function PersonSheet({
  open,
  onOpenChange,
  profile,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profile: Profile | null;
}) {
  const {
    currentProfile,
    slots,
    tasks,
    updateProfile,
    replaceAvailability,
    updateTaskStatus,
    showToast,
  } = useAppData();

  const [name, setName] = useState("");
  const [draftSlots, setDraftSlots] = useState<DraftSlot[]>([]);
  const [assignOpen, setAssignOpen] = useState(false);
  const [editTask, setEditTask] = useState<TaskWithAssignees | null>(null);
  const [saving, setSaving] = useState(false);

  const canEdit = Boolean(
    currentProfile &&
      profile &&
      canEditOwnProfile(currentProfile.role, currentProfile.id, profile.id),
  );
  const canAssign = Boolean(
    currentProfile &&
      profile &&
      (isAdminOrOwner(currentProfile.role) || currentProfile.id === profile.id),
  );

  const currentTask = useMemo(
    () => (profile ? pickCurrentTask(tasks, profile.id) : null),
    [tasks, profile],
  );

  useEffect(() => {
    if (!open || !profile) return;
    setName(profile.display_name);
    setDraftSlots(
      slots
        .filter((s) => s.profile_id === profile.id)
        .map((s) => ({
          key: s.id,
          weekday: s.weekday,
          start_time: s.start_time.slice(0, 5),
          end_time: s.end_time.slice(0, 5),
        })),
    );
  }, [open, profile, slots]);

  function addSlot(weekday: number) {
    setDraftSlots((prev) => [
      ...prev,
      { key: createId("draft"), weekday, start_time: "10:00", end_time: "14:00" },
    ]);
  }

  async function saveProfileAndSchedule() {
    if (!profile || !canEdit) return;
    if (!name.trim()) {
      showToast("Укажите имя");
      return;
    }
    for (const s of draftSlots) {
      if (timeToMinutes(s.end_time) <= timeToMinutes(s.start_time)) {
        showToast(`Неверный интервал: ${WEEKDAY_LABELS[s.weekday]}`);
        return;
      }
    }
    setSaving(true);
    try {
      await updateProfile(profile.id, { display_name: name.trim() });
      await replaceAvailability(
        profile.id,
        draftSlots.map((s) => ({
          weekday: s.weekday,
          start_time: s.start_time,
          end_time: s.end_time,
          max_hours: null,
          note: null,
        })),
      );
    } finally {
      setSaving(false);
    }
  }

  if (!profile) return null;

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-hidden flex flex-col p-0">
          <div className="p-6 pb-2">
            <DialogHeader>
              <DialogTitle className="text-xl font-medium tracking-tight">
                {profile.display_name}
              </DialogTitle>
            </DialogHeader>
          </div>

          <div className="flex-1 overflow-y-auto px-6 space-y-8 pb-4">
            <section className="space-y-2">
              <Label htmlFor="person-name">Имя</Label>
              <Input
                id="person-name"
                value={name}
                disabled={!canEdit}
                onChange={(e) => setName(e.target.value)}
                className="rounded-lg"
              />
            </section>

            <section className="space-y-3">
              <div className="text-sm font-medium text-[var(--twp-fg)]">Сейчас</div>
              {currentTask ? (
                <div className="space-y-2 border-b border-neutral-200 pb-4">
                  <button
                    type="button"
                    className="text-left text-base text-[var(--twp-fg)] hover:underline"
                    onClick={() => {
                      setEditTask(currentTask);
                      setAssignOpen(true);
                    }}
                  >
                    {currentTask.title}
                  </button>
                  <select
                    className="form-control h-10 w-full rounded-lg border border-neutral-200 px-3 text-sm"
                    value={currentTask.status}
                    disabled={!canEdit}
                    onChange={(e) =>
                      void updateTaskStatus(currentTask.id, e.target.value as TaskStatus)
                    }
                  >
                    {(Object.keys(TASK_STATUS_LABELS) as TaskStatus[]).map((v) => (
                      <option key={v} value={v}>
                        {TASK_STATUS_LABELS[v]}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <p className="text-sm text-neutral-400">Свободен</p>
              )}
            </section>

            <section className="space-y-4">
              <div className="text-sm font-medium text-[var(--twp-fg)]">Рабочее время</div>
              {WEEKDAY_LABELS.map((label, weekday) => {
                const daySlots = draftSlots.filter((s) => s.weekday === weekday);
                return (
                  <div key={label} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-neutral-500">{label}</span>
                      {canEdit ? (
                        <button
                          type="button"
                          className="text-xs text-neutral-400 hover:text-neutral-700"
                          onClick={() => addSlot(weekday)}
                        >
                          + интервал
                        </button>
                      ) : null}
                    </div>
                    {daySlots.length === 0 ? (
                      <div className="text-sm text-neutral-300">—</div>
                    ) : (
                      daySlots.map((s) => (
                        <div key={s.key} className="flex gap-2 items-center">
                          <Input
                            type="time"
                            className="rounded-lg h-9"
                            value={s.start_time}
                            disabled={!canEdit}
                            onChange={(e) =>
                              setDraftSlots((prev) =>
                                prev.map((x) =>
                                  x.key === s.key ? { ...x, start_time: e.target.value } : x,
                                ),
                              )
                            }
                          />
                          <span className="text-neutral-300">–</span>
                          <Input
                            type="time"
                            className="rounded-lg h-9"
                            value={s.end_time}
                            disabled={!canEdit}
                            onChange={(e) =>
                              setDraftSlots((prev) =>
                                prev.map((x) =>
                                  x.key === s.key ? { ...x, end_time: e.target.value } : x,
                                ),
                              )
                            }
                          />
                          {canEdit ? (
                            <button
                              type="button"
                              className="text-neutral-300 hover:text-neutral-600 text-sm px-1"
                              onClick={() =>
                                setDraftSlots((prev) => prev.filter((x) => x.key !== s.key))
                              }
                            >
                              ✕
                            </button>
                          ) : null}
                        </div>
                      ))
                    )}
                  </div>
                );
              })}
            </section>
          </div>

          <div className="border-t border-[var(--twp-line)] p-4 flex flex-col gap-2 bg-[var(--twp-card)]">
            {canAssign ? (
              <Button
                type="button"
                variant="secondary"
                className="w-full rounded-lg"
                onClick={() => {
                  setEditTask(null);
                  setAssignOpen(true);
                }}
              >
                Назначить задачу
              </Button>
            ) : null}
            {canEdit ? (
              <Button
                type="button"
                className="w-full rounded-lg"
                disabled={saving}
                onClick={() => void saveProfileAndSchedule()}
              >
                {saving ? "Сохранение…" : "Сохранить"}
              </Button>
            ) : null}
            <Button
              type="button"
              variant="ghost"
              className="w-full rounded-lg"
              onClick={() => onOpenChange(false)}
            >
              Закрыть
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <TaskDialog
        open={assignOpen}
        onOpenChange={(v) => {
          setAssignOpen(v);
          if (!v) setEditTask(null);
        }}
        task={editTask}
        presetAssigneeId={editTask ? undefined : profile.id}
      />
    </>
  );
}
