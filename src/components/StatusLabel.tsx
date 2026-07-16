import React from "react";
import { TASK_STATUS_LABELS, type TaskStatus } from "../lib/types";

export function StatusLabel({
  status,
  free,
}: {
  status?: TaskStatus | null;
  free?: boolean;
}) {
  if (free || !status) {
    return (
      <span className="status-pill" data-status="free">
        Свободен
      </span>
    );
  }
  return (
    <span className="status-pill" data-status={status}>
      {TASK_STATUS_LABELS[status]}
    </span>
  );
}
