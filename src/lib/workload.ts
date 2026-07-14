import type { AvailabilitySlot, TaskStatus, TaskWithAssignees } from "./types";
import { ACTIVE_TASK_STATUSES } from "./types";
import { availableHoursForDay, availableHoursForWeek } from "./availability";
import { slotDurationHours } from "./time";

const LOAD_STATUSES: TaskStatus[] = ACTIVE_TASK_STATUSES.filter((s) => s !== "new");

export type WorkloadRow = {
  profileId: string;
  availableHours: number;
  assignedHours: number;
  freeHours: number;
  loadPercent: number;
  overloaded: boolean;
};

export function taskHours(task: TaskWithAssignees): number {
  if (task.estimated_hours != null && task.estimated_hours > 0) {
    return task.estimated_hours;
  }
  if (task.scheduled_start && task.scheduled_end) {
    return slotDurationHours({
      start_time: task.scheduled_start,
      end_time: task.scheduled_end,
    });
  }
  return 0;
}

export function assignedHoursForProfileOnDate(
  tasks: TaskWithAssignees[],
  profileId: string,
  dateISO: string,
): number {
  return tasks
    .filter(
      (t) =>
        t.assignee_ids.includes(profileId) &&
        t.scheduled_date === dateISO &&
        LOAD_STATUSES.includes(t.status),
    )
    .reduce((sum, t) => sum + taskHours(t), 0);
}

export function assignedHoursForProfileInDates(
  tasks: TaskWithAssignees[],
  profileId: string,
  datesISO: string[],
): number {
  const set = new Set(datesISO);
  return datesISO.length
    ? tasks
        .filter(
          (t) =>
            t.assignee_ids.includes(profileId) &&
            t.scheduled_date &&
            set.has(t.scheduled_date) &&
            LOAD_STATUSES.includes(t.status),
        )
        .reduce((sum, t) => sum + taskHours(t), 0)
    : 0;
}

export function computeWorkload(params: {
  profileId: string;
  slots: AvailabilitySlot[];
  tasks: TaskWithAssignees[];
  mode: "day" | "week";
  dateISO: string;
  weekDatesISO: string[];
}): WorkloadRow {
  const { profileId, slots, tasks, mode, dateISO, weekDatesISO } = params;
  const availableHours =
    mode === "day"
      ? availableHoursForDay(slots, profileId, dateISO)
      : availableHoursForWeek(slots, profileId, weekDatesISO);
  const assignedHours =
    mode === "day"
      ? assignedHoursForProfileOnDate(tasks, profileId, dateISO)
      : assignedHoursForProfileInDates(tasks, profileId, weekDatesISO);
  const freeHours = availableHours - assignedHours;
  const loadPercent =
    availableHours > 0 ? Math.round((assignedHours / availableHours) * 100) : assignedHours > 0 ? 100 : 0;
  return {
    profileId,
    availableHours,
    assignedHours,
    freeHours,
    loadPercent,
    overloaded: assignedHours > availableHours + 0.01,
  };
}

export function exceedsAvailability(params: {
  availableHours: number;
  nextAssignedHours: number;
}): boolean {
  return params.nextAssignedHours > params.availableHours + 0.01;
}
