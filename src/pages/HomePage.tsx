import React, { useMemo, useState } from "react";
import { useAppData } from "../contexts/AppDataContext";
import { formatISODate } from "../lib/date";
import { isWorkingOnDate } from "../lib/availability";
import { pickCurrentTask, workTimeTodayLabel, type PersonRow } from "../lib/personWork";
import { PersonCard } from "../components/PersonCard";
import { PersonSheet } from "../components/PersonSheet";
import type { Profile } from "../lib/types";

export function HomePage() {
  const { profiles, tasks, slots } = useAppData();
  const today = formatISODate(new Date());
  const [selected, setSelected] = useState<Profile | null>(null);

  const rows = useMemo((): PersonRow[] => {
    return profiles
      .filter((p) => isWorkingOnDate(slots, p.id, today))
      .map((profile) => ({
        profile,
        timeLabel: workTimeTodayLabel(slots, profile.id, today),
        working: true,
        task: pickCurrentTask(tasks, profile.id),
      }))
      .sort((a, b) => a.profile.display_name.localeCompare(b.profile.display_name, "ru"));
  }, [profiles, tasks, slots, today]);

  return (
    <div>
      <header className="mb-8 sm:mb-10">
        <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight">Сегодня</h2>
        <p className="mt-2 text-[var(--twp-muted)]">Кто на связи и чем занят</p>
      </header>

      {rows.length === 0 ? (
        <p className="text-[var(--twp-muted)] py-16">Сегодня никто не в графике</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
          {rows.map((row) => (
            <PersonCard key={row.profile.id} row={row} onOpen={() => setSelected(row.profile)} />
          ))}
        </div>
      )}

      <PersonSheet
        open={Boolean(selected)}
        onOpenChange={(v) => {
          if (!v) setSelected(null);
        }}
        profile={selected}
      />
    </div>
  );
}
