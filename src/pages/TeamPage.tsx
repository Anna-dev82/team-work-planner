import React, { useMemo, useState } from "react";
import { useAppData } from "../contexts/AppDataContext";
import { Card } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { AvatarCircle } from "../components/AvatarCircle";
import { formatISODate } from "../lib/date";
import { formatSlotsLabel, isWorkingOnDate, slotsForDay } from "../lib/availability";
import { ACTIVE_TASK_STATUSES, ROLE_LABELS, type Role } from "../lib/types";
import { canAssignAdminRole } from "../lib/permissions";

export function TeamPage() {
  const { profiles, slots, tasks, currentProfile, updateProfile, showToast } = useAppData();
  const [q, setQ] = useState("");
  const today = formatISODate(new Date());
  const canRoles = canAssignAdminRole(currentProfile?.role);

  const filtered = useMemo(
    () =>
      profiles.filter((p) => {
        if (!q.trim()) return true;
        return p.display_name.toLowerCase().includes(q.toLowerCase());
      }),
    [profiles, q],
  );

  async function onRoleChange(profileId: string, role: Role) {
    if (role === "owner") {
      showToast("Роль owner так назначать нельзя");
      return;
    }
    const target = profiles.find((p) => p.id === profileId);
    if (target?.role === "owner") {
      showToast("Роль owner менять нельзя");
      return;
    }
    await updateProfile(profileId, { role });
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Команда</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Кто в команде, когда работает и чем занят
        </p>
      </div>

      <Input
        placeholder="Поиск по имени"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />

      {filtered.length === 0 ? (
        <Card className="p-8 text-center text-slate-500">Никого не найдено</Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((p) => {
            const daySlots = slotsForDay(slots, p.id, today);
            const working = isWorkingOnDate(slots, p.id, today);
            const myTasks = tasks.filter(
              (t) => t.assignee_ids.includes(p.id) && ACTIVE_TASK_STATUSES.includes(t.status),
            );
            return (
              <Card key={p.id} className="p-4 space-y-3">
                <div className="flex items-start gap-3">
                  <AvatarCircle name={p.display_name} url={p.avatar_url} />
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold truncate">{p.display_name}</div>
                    <div className="text-xs text-slate-400 mt-1">
                      {ROLE_LABELS[p.role]} · {p.timezone}
                    </div>
                  </div>
                </div>
                <div className="text-sm">
                  <span className={working ? "text-emerald-600 dark:text-emerald-300" : "text-slate-500"}>
                    {working ? "Сегодня работает" : "Сегодня не в графике"}
                  </span>
                  <div className="text-slate-500">{formatSlotsLabel(daySlots)}</div>
                </div>
                <div className="text-sm space-y-1">
                  <div className="text-slate-500">Сейчас:</div>
                  {myTasks.length === 0 ? (
                    <div className="text-slate-400">Нет активных задач</div>
                  ) : (
                    myTasks.slice(0, 3).map((t) => (
                      <div key={t.id} className="truncate">
                        · {t.title}
                      </div>
                    ))
                  )}
                  {myTasks.length > 3 ? (
                    <div className="text-slate-400">ещё {myTasks.length - 3}…</div>
                  ) : null}
                </div>
                {canRoles && p.role !== "owner" ? (
                  <div>
                    <label className="text-xs text-slate-500">Роль</label>
                    <select
                      className="form-control h-9 w-full rounded-xl px-3 text-sm mt-1"
                      value={p.role}
                      onChange={(e) => void onRoleChange(p.id, e.target.value as Role)}
                    >
                      <option value="member">{ROLE_LABELS.member}</option>
                      <option value="admin">{ROLE_LABELS.admin}</option>
                    </select>
                  </div>
                ) : null}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
