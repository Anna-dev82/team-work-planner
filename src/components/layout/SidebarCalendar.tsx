import React, { useMemo, useState } from "react";
import { addMonths, formatISODate, getCalendarMonthDays, parseISODate } from "../../lib/date";
import { cn } from "../../lib/utils";

const WEEKDAY_LABELS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];

export function SidebarCalendar({
  selectedDateISO,
  onSelectDate,
  datesWithMeetings,
}: {
  selectedDateISO: string;
  onSelectDate: (iso: string) => void;
  datesWithMeetings: Set<string>;
}) {
  const selectedDate = parseISODate(selectedDateISO);
  const [viewMonth, setViewMonth] = useState(
    () => new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1),
  );

  const monthDays = useMemo(() => getCalendarMonthDays(viewMonth), [viewMonth]);
  const monthTitle = viewMonth.toLocaleDateString("ru-RU", { month: "long", year: "numeric" });
  const todayISO = formatISODate(new Date());

  return (
    <div className="rounded-2xl border border-[var(--twp-line)] bg-[var(--twp-card)] p-4 sm:p-5 lg:sticky lg:top-4">
      <div className="flex items-center justify-between gap-2 mb-3">
        <button
          type="button"
          className="h-9 w-9 rounded-lg text-[var(--twp-muted)] hover:bg-[var(--twp-soft)]"
          onClick={() => setViewMonth((m) => addMonths(m, -1))}
          aria-label="Предыдущий месяц"
        >
          ‹
        </button>
        <div className="text-sm font-medium capitalize text-center min-w-0 truncate">
          {monthTitle}
        </div>
        <button
          type="button"
          className="h-9 w-9 rounded-lg text-[var(--twp-muted)] hover:bg-[var(--twp-soft)]"
          onClick={() => setViewMonth((m) => addMonths(m, 1))}
          aria-label="Следующий месяц"
        >
          ›
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 mb-1">
        {WEEKDAY_LABELS.map((label) => (
          <div
            key={label}
            className="text-center text-[10px] font-medium text-[var(--twp-muted)] py-1"
          >
            {label}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {monthDays.map(({ dateISO, inMonth }) => {
          const hasMeetings = datesWithMeetings.has(dateISO);
          const isSelected = dateISO === selectedDateISO;
          const isToday = dateISO === todayISO;
          const dayNum = parseISODate(dateISO).getDate();

          return (
            <button
              key={dateISO}
              type="button"
              onClick={() => onSelectDate(dateISO)}
              className={cn(
                "relative flex h-9 w-full flex-col items-center justify-center rounded-lg text-xs transition",
                inMonth
                  ? "text-[var(--twp-fg)] hover:bg-[var(--twp-soft)]"
                  : "text-[var(--twp-muted)] opacity-40",
                isSelected &&
                  "bg-[var(--twp-accent)] text-[var(--twp-on-accent)] hover:bg-[var(--twp-accent-hover)]",
                isToday && !isSelected && "ring-1 ring-[var(--twp-accent)]/40",
              )}
            >
              {dayNum}
              {hasMeetings && inMonth ? (
                <span
                  className={cn(
                    "absolute bottom-0.5 h-1 w-1 rounded-full",
                    isSelected ? "bg-[var(--twp-on-accent)]" : "bg-[var(--twp-accent)]",
                  )}
                  aria-hidden
                />
              ) : null}
            </button>
          );
        })}
      </div>

      <p className="mt-3 text-[11px] text-[var(--twp-muted)] leading-snug">
        Точка — есть задачи. Нажмите день, чтобы открыть.
      </p>
    </div>
  );
}
