import React, { useMemo, useState } from "react";
import { useAppData } from "../contexts/AppDataContext";
import { formatSlotsLabel } from "../lib/availability";
import { type AvailabilitySlot, type Profile } from "../lib/types";
import { PersonSheet } from "../components/PersonSheet";

const WEEKDAY_SHORT = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];

function scheduleLabel(slots: AvailabilitySlot[], profileId: string): string {
  const parts: string[] = [];
  for (let weekday = 0; weekday < 7; weekday++) {
    const daySlots = slots.filter((s) => s.profile_id === profileId && s.weekday === weekday);
    if (!daySlots.length) continue;
    parts.push(`${WEEKDAY_SHORT[weekday]} ${formatSlotsLabel(daySlots)}`);
  }
  return parts.length ? parts.join(" · ") : "график не указан";
}

export function TeamPage() {
  const { profiles, slots } = useAppData();
  const [selected, setSelected] = useState<Profile | null>(null);
  const [q, setQ] = useState("");

  const rows = useMemo(() => {
    const query = q.trim().toLowerCase();
    return profiles
      .filter((p) => !query || p.display_name.toLowerCase().includes(query))
      .map((profile) => ({
        profile,
        schedule: scheduleLabel(slots, profile.id),
      }))
      .sort((a, b) => a.profile.display_name.localeCompare(b.profile.display_name, "ru"));
  }, [profiles, slots, q]);

  return (
    <div>
      <header className="mb-8 sm:mb-10">
        <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight">Команда</h2>
        <p className="mt-2 text-[var(--twp-muted)]">Имена и расписание</p>
      </header>

      <input
        className="form-control mb-8 h-11 w-full max-w-md rounded-lg border border-neutral-200 px-4 text-sm"
        placeholder="Поиск"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />

      {rows.length === 0 ? (
        <p className="text-[var(--twp-muted)] py-16">Никого не найдено</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
          {rows.map(({ profile, schedule }) => (
            <button
              key={profile.id}
              type="button"
              onClick={() => setSelected(profile)}
              className="h-full w-full text-left rounded-2xl border border-[var(--twp-line)] bg-[var(--twp-card)] p-5 sm:p-6 transition hover:border-[var(--twp-accent)]/35"
            >
              <div className="text-xl sm:text-2xl font-medium tracking-tight">
                {profile.display_name}
              </div>
              <div className="mt-3 text-sm leading-relaxed text-[var(--twp-muted)]">{schedule}</div>
            </button>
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
