import type { Profile, TaskStatus, TaskWithAssignees } from "./types";
import { ACTIVE_TASK_STATUSES } from "./types";
import { formatSlotsLabel, slotsForDay } from "./availability";

const STATUS_RANK: Record<TaskStatus, number> = {
  in_progress: 0,
  review: 1,
  planned: 2,
  new: 3,
  deferred: 4,
  done: 5,
  cancelled: 6,
};

/** Активная «текущая» задача сотрудника (приоритет: в работе → проверка → …). */
export function pickCurrentTask(
  tasks: TaskWithAssignees[],
  profileId: string,
): TaskWithAssignees | null {
  const mine = tasks.filter(
    (t) => t.assignee_ids.includes(profileId) && ACTIVE_TASK_STATUSES.includes(t.status),
  );
  if (!mine.length) return null;
  return [...mine].sort((a, b) => {
    const r = STATUS_RANK[a.status] - STATUS_RANK[b.status];
    if (r !== 0) return r;
    return (b.updated_at || "").localeCompare(a.updated_at || "");
  })[0];
}

export function workTimeTodayLabel(
  slots: Parameters<typeof slotsForDay>[0],
  profileId: string,
  dateISO: string,
): string {
  return formatSlotsLabel(slotsForDay(slots, profileId, dateISO));
}

export type PersonRow = {
  profile: Profile;
  timeLabel: string;
  working: boolean;
  task: TaskWithAssignees | null;
};
