import { describe, expect, it } from "vitest";
import { sumAvailableHours, timeRangesOverlap, findOverlappingPairs } from "../time";
import { availableHoursForDay, availableHoursForWeek } from "../availability";
import { computeWorkload, exceedsAvailability, taskHours } from "../workload";
import type { AvailabilitySlot, TaskWithAssignees } from "../types";

const baseSlot = (over: Partial<AvailabilitySlot> = {}): AvailabilitySlot => ({
  id: "s1",
  profile_id: "p1",
  weekday: 0,
  start_time: "18:00",
  end_time: "22:00",
  max_hours: null,
  note: null,
  created_at: "",
  updated_at: "",
  ...over,
});

describe("sumAvailableHours", () => {
  it("sums slot durations", () => {
    expect(
      sumAvailableHours([
        { start_time: "10:00", end_time: "13:00" },
        { start_time: "18:00", end_time: "20:00" },
      ]),
    ).toBe(5);
  });

  it("respects max_hours cap", () => {
    expect(
      sumAvailableHours([{ start_time: "09:00", end_time: "18:00", max_hours: 4 }]),
    ).toBe(4);
  });
});

describe("time range overlap", () => {
  it("detects overlapping intervals", () => {
    expect(
      timeRangesOverlap(
        { start_time: "10:00", end_time: "12:00" },
        { start_time: "11:00", end_time: "13:00" },
      ),
    ).toBe(true);
  });

  it("allows adjacent intervals", () => {
    expect(
      timeRangesOverlap(
        { start_time: "10:00", end_time: "12:00" },
        { start_time: "12:00", end_time: "13:00" },
      ),
    ).toBe(false);
  });

  it("finds overlapping pairs", () => {
    const pairs = findOverlappingPairs([
      { start_time: "10:00", end_time: "12:00" },
      { start_time: "11:30", end_time: "13:00" },
      { start_time: "14:00", end_time: "15:00" },
    ]);
    expect(pairs).toHaveLength(1);
  });
});

describe("availability hours", () => {
  // 2026-07-13 is Monday
  const monday = "2026-07-13";
  const slots = [
    baseSlot({ weekday: 0, start_time: "18:00", end_time: "22:00", max_hours: 4 }),
    baseSlot({ id: "s2", weekday: 2, start_time: "10:00", end_time: "13:00" }),
  ];

  it("calculates hours for a day", () => {
    expect(availableHoursForDay(slots, "p1", monday)).toBe(4);
  });

  it("calculates hours for a week", () => {
    const week = [
      "2026-07-13",
      "2026-07-14",
      "2026-07-15",
      "2026-07-16",
      "2026-07-17",
      "2026-07-18",
      "2026-07-19",
    ];
    expect(availableHoursForWeek(slots, "p1", week)).toBe(7);
  });
});

describe("workload", () => {
  const task = (over: Partial<TaskWithAssignees> = {}): TaskWithAssignees => ({
    id: "t1",
    title: "T",
    description: null,
    department: null,
    status: "planned",
    priority: "normal",
    estimated_hours: 3,
    created_by: null,
    start_date: null,
    due_date: null,
    scheduled_date: "2026-07-13",
    scheduled_start: "18:00",
    scheduled_end: "21:00",
    links: [],
    materials: null,
    completed_at: null,
    created_at: "",
    updated_at: "",
    assignee_ids: ["p1"],
    ...over,
  });

  it("uses estimated_hours when present", () => {
    expect(taskHours(task())).toBe(3);
  });

  it("marks overload when assigned exceeds available", () => {
    const row = computeWorkload({
      profileId: "p1",
      slots: [baseSlot({ max_hours: 2 })],
      tasks: [task({ estimated_hours: 5 })],
      mode: "day",
      dateISO: "2026-07-13",
      weekDatesISO: [],
    });
    expect(row.overloaded).toBe(true);
    expect(row.loadPercent).toBeGreaterThan(100);
  });

  it("exceedsAvailability helper", () => {
    expect(exceedsAvailability({ availableHours: 4, nextAssignedHours: 5 })).toBe(true);
    expect(exceedsAvailability({ availableHours: 4, nextAssignedHours: 4 })).toBe(false);
  });
});
