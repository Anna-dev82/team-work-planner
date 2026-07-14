import type { AvailabilitySlot, TaskWithAssignees } from "./types";
import { sumAvailableHours, timeToMinutes } from "./time";
import { parseISODate } from "./date";

/** JS Date getDay() Sunday=0 → app weekday Monday=0. */
export function dateToWeekday(dateISO: string): number {
  const d = parseISODate(dateISO);
  return (d.getDay() + 6) % 7;
}

export function slotsForDay(
  slots: AvailabilitySlot[],
  profileId: string,
  dateISO: string,
): AvailabilitySlot[] {
  const weekday = dateToWeekday(dateISO);
  return slots.filter((s) => s.profile_id === profileId && s.weekday === weekday);
}

export function availableHoursForDay(
  slots: AvailabilitySlot[],
  profileId: string,
  dateISO: string,
): number {
  return sumAvailableHours(slotsForDay(slots, profileId, dateISO));
}

export function availableHoursForWeek(
  slots: AvailabilitySlot[],
  profileId: string,
  weekDatesISO: string[],
): number {
  return weekDatesISO.reduce(
    (sum, dateISO) => sum + availableHoursForDay(slots, profileId, dateISO),
    0,
  );
}

export function formatSlotsLabel(slots: AvailabilitySlot[]): string {
  if (!slots.length) return "не работаю";
  return slots
    .map((s) => `${s.start_time.slice(0, 5)}–${s.end_time.slice(0, 5)}`)
    .join(", ");
}

export function isWorkingOnDate(
  slots: AvailabilitySlot[],
  profileId: string,
  dateISO: string,
): boolean {
  return slotsForDay(slots, profileId, dateISO).length > 0;
}
