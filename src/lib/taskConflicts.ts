import type { TaskWithAssignees } from "./types";
import { timeRangesOverlap } from "./time";

export function findTaskScheduleOverlaps(params: {
  tasks: TaskWithAssignees[];
  profileId: string;
  dateISO: string;
  startTime: string;
  endTime: string;
  excludeTaskId?: string;
}): TaskWithAssignees[] {
  const { tasks, profileId, dateISO, startTime, endTime, excludeTaskId } = params;
  if (!startTime || !endTime) return [];

  return tasks.filter((t) => {
    if (excludeTaskId && t.id === excludeTaskId) return false;
    if (!t.assignee_ids.includes(profileId)) return false;
    if (t.scheduled_date !== dateISO) return false;
    if (!t.scheduled_start || !t.scheduled_end) return false;
    if (t.status === "cancelled" || t.status === "done") return false;
    return timeRangesOverlap(
      { start_time: startTime, end_time: endTime },
      { start_time: t.scheduled_start, end_time: t.scheduled_end },
    );
  });
}
