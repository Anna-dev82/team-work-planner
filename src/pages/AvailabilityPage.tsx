import React, { useEffect, useMemo, useState } from "react";
import { useAppData } from "../contexts/AppDataContext";
import { Card } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import { WEEKDAY_LABELS } from "../lib/types";
import { canEditOwnProfile } from "../lib/permissions";
import { timeToMinutes } from "../lib/time";
import { createId } from "../lib/id";

type DraftSlot = {
  key: string;
  weekday: number;
  start_time: string;
  end_time: string;
  max_hours: string;
  note: string;
};

export function AvailabilityPage() {
  const { currentProfile, profiles, slots, replaceAvailability, showToast } = useAppData();
  const [targetId, setTargetId] = useState(currentProfile?.id ?? "");
  const [draft, setDraft] = useState<DraftSlot[]>([]);

  useEffect(() => {
    if (currentProfile && !targetId) setTargetId(currentProfile.id);
  }, [currentProfile, targetId]);

  const canEdit =
    currentProfile &&
    targetId &&
    canEditOwnProfile(currentProfile.role, currentProfile.id, targetId);

  useEffect(() => {
    if (!targetId) return;
    setDraft(
      slots
        .filter((s) => s.profile_id === targetId)
        .map((s) => ({
          key: s.id,
          weekday: s.weekday,
          start_time: s.start_time.slice(0, 5),
          end_time: s.end_time.slice(0, 5),
          max_hours: s.max_hours != null ? String(s.max_hours) : "",
          note: s.note ?? "",
        })),
    );
  }, [slots, targetId]);

  const byDay = useMemo(() => {
    const map: Record<number, DraftSlot[]> = { 0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] };
    for (const s of draft) map[s.weekday]?.push(s);
    return map;
  }, [draft]);

  function addSlot(weekday: number) {
    setDraft((prev) => [
      ...prev,
      {
        key: createId("draft"),
        weekday,
        start_time: "10:00",
        end_time: "14:00",
        max_hours: "",
        note: "",
      },
    ]);
  }

  function updateSlot(key: string, patch: Partial<DraftSlot>) {
    setDraft((prev) => prev.map((s) => (s.key === key ? { ...s, ...patch } : s)));
  }

  function removeSlot(key: string) {
    setDraft((prev) => prev.filter((s) => s.key !== key));
  }

  async function onSave() {
    if (!targetId || !canEdit) return;
    for (const s of draft) {
      if (timeToMinutes(s.end_time) <= timeToMinutes(s.start_time)) {
        showToast(`Неверный интервал: ${WEEKDAY_LABELS[s.weekday]} ${s.start_time}–${s.end_time}`);
        return;
      }
    }
    await replaceAvailability(
      targetId,
      draft.map((s) => ({
        weekday: s.weekday,
        start_time: s.start_time,
        end_time: s.end_time,
        max_hours: s.max_hours ? Number(s.max_hours) : null,
        note: s.note.trim() || null,
      })),
    );
  }

  if (!currentProfile) {
    return <Card className="p-8 text-center text-slate-500">Нужен текущий пользователь</Card>;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">График</h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            В какие дни и часы человек обычно на связи
          </p>
        </div>
        <div className="sm:w-64">
          <Label htmlFor="who">Сотрудник</Label>
          <select
            id="who"
            className="form-control h-11 w-full rounded-2xl px-4 text-sm"
            value={targetId}
            onChange={(e) => setTargetId(e.target.value)}
          >
            {profiles.map((p) => (
              <option key={p.id} value={p.id}>
                {p.display_name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {!canEdit ? (
        <Card className="p-4 text-sm text-amber-800 dark:text-amber-200 bg-amber-500/10">
          Можно только просматривать чужую доступность. Редактировать — свою или (admin/owner) любого.
        </Card>
      ) : null}

      <div className="space-y-3">
        {WEEKDAY_LABELS.map((label, weekday) => (
          <Card key={label} className="p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="font-semibold">{label}</div>
              {canEdit ? (
                <Button type="button" variant="secondary" size="sm" onClick={() => addSlot(weekday)}>
                  + Интервал
                </Button>
              ) : null}
            </div>
            {byDay[weekday].length === 0 ? (
              <div className="text-sm text-slate-500">не работаю</div>
            ) : (
              byDay[weekday].map((s) => (
                <div key={s.key} className="grid gap-2 sm:grid-cols-4 items-end">
                  <div>
                    <Label>Начало</Label>
                    <Input
                      type="time"
                      value={s.start_time}
                      disabled={!canEdit}
                      onChange={(e) => updateSlot(s.key, { start_time: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>Конец</Label>
                    <Input
                      type="time"
                      value={s.end_time}
                      disabled={!canEdit}
                      onChange={(e) => updateSlot(s.key, { end_time: e.target.value })}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Label>Комментарий</Label>
                    <div className="flex gap-2">
                      <Textarea
                        className="min-h-11"
                        rows={1}
                        value={s.note}
                        disabled={!canEdit}
                        onChange={(e) => updateSlot(s.key, { note: e.target.value })}
                      />
                      {canEdit ? (
                        <Button type="button" variant="danger" size="sm" onClick={() => removeSlot(s.key)}>
                          ✕
                        </Button>
                      ) : null}
                    </div>
                  </div>
                </div>
              ))
            )}
          </Card>
        ))}
      </div>

      {canEdit ? (
        <Button type="button" onClick={() => void onSave()}>
        Сохранить график
        </Button>
      ) : null}
    </div>
  );
}
