/** Normalize "HH:mm" or "HH:mm:ss" to minutes since midnight. */
export function timeToMinutes(time: string): number {
  const [h, m] = time.split(":").map((v) => Number(v));
  return h * 60 + (m || 0);
}

export function minutesToTime(total: number): string {
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function normalizeTime(time: string): string {
  const [h, m] = time.split(":");
  return `${String(Number(h)).padStart(2, "0")}:${String(Number(m || 0)).padStart(2, "0")}`;
}

export type TimeRange = {
  start_time: string;
  end_time: string;
};

/** True if [aStart, aEnd) overlaps [bStart, bEnd). */
export function rangesOverlapMinutes(
  aStart: number,
  aEnd: number,
  bStart: number,
  bEnd: number,
): boolean {
  return aStart < bEnd && aEnd > bStart;
}

export function timeRangesOverlap(a: TimeRange, b: TimeRange): boolean {
  return rangesOverlapMinutes(
    timeToMinutes(a.start_time),
    timeToMinutes(a.end_time),
    timeToMinutes(b.start_time),
    timeToMinutes(b.end_time),
  );
}

export function slotDurationHours(slot: TimeRange): number {
  const start = timeToMinutes(slot.start_time);
  const end = timeToMinutes(slot.end_time);
  if (end <= start) return 0;
  return (end - start) / 60;
}

/** Sum open hours for slots, respecting optional max_hours per slot. */
export function sumAvailableHours(
  slots: Array<TimeRange & { max_hours?: number | null }>,
): number {
  return slots.reduce((sum, slot) => {
    const duration = slotDurationHours(slot);
    const capped =
      slot.max_hours != null && slot.max_hours >= 0
        ? Math.min(duration, slot.max_hours)
        : duration;
    return sum + capped;
  }, 0);
}

export function findOverlappingPairs<T extends TimeRange>(
  items: T[],
): Array<[T, T]> {
  const pairs: Array<[T, T]> = [];
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      if (timeRangesOverlap(items[i], items[j])) {
        pairs.push([items[i], items[j]]);
      }
    }
  }
  return pairs;
}
