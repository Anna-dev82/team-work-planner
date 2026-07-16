import React from "react";
import type { PersonRow } from "../lib/personWork";
import { StatusLabel } from "./StatusLabel";

export function PersonListRow({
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
      className="w-full text-left border-b border-neutral-200 py-6 first:pt-0 hover:bg-neutral-50/80 transition-colors -mx-2 px-2 rounded-sm"
    >
      <div className="text-xl font-medium tracking-tight text-neutral-900">
        {profile.display_name}
      </div>
      <div className="mt-1 text-sm text-neutral-500">{timeLabel}</div>
      <div className="mt-3 text-base text-neutral-800">
        {task ? task.title : "Свободен"}
      </div>
      {task ? (
        <div className="mt-1">
          <StatusLabel status={task.status} />
        </div>
      ) : null}
    </button>
  );
}
