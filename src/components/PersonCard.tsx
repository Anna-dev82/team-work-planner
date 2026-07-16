import React from "react";
import type { PersonRow } from "../lib/personWork";
import { StatusLabel } from "./StatusLabel";

export function PersonCard({
  row,
  onOpen,
}: {
  row: PersonRow;
  onOpen: () => void;
}) {
  const { profile, timeLabel, task } = row;
  return (
    <button
      type="button"
      onClick={onOpen}
      className="h-full w-full text-left rounded-2xl border border-[var(--twp-line)] bg-[var(--twp-card)] p-5 sm:p-6 transition hover:border-[var(--twp-accent)]/35"
    >
      <div className="text-xl sm:text-2xl font-medium tracking-tight">{profile.display_name}</div>
      <div className="mt-2 text-sm text-[var(--twp-muted)]">{timeLabel}</div>
      <div className="mt-5 text-base sm:text-lg leading-snug min-h-[2.5rem]">
        {task ? task.title : "Свободен"}
      </div>
      <div className="mt-3">
        {task ? <StatusLabel status={task.status} /> : <StatusLabel free />}
      </div>
    </button>
  );
}
