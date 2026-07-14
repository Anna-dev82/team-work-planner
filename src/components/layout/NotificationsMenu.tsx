import React, { useMemo, useState } from "react";
import { useAppData } from "../../contexts/AppDataContext";
import { Button } from "../ui/button";
import { cn } from "../../lib/utils";

export function NotificationsMenu() {
  const {
    notifications,
    currentProfile,
    markNotificationRead,
    markAllNotificationsRead,
  } = useAppData();
  const [open, setOpen] = useState(false);

  const mine = useMemo(
    () =>
      notifications.filter((n) => n.profile_id === currentProfile?.id).slice(0, 30),
    [notifications, currentProfile],
  );
  const unread = mine.filter((n) => !n.is_read).length;

  return (
    <div className="relative">
      <Button type="button" variant="secondary" size="sm" onClick={() => setOpen((v) => !v)}>
        Уведомления{unread ? ` (${unread})` : ""}
      </Button>
      {open ? (
        <div className="absolute right-0 mt-2 w-[min(92vw,22rem)] rounded-2xl bg-white dark:bg-slate-900 ring-1 ring-slate-200 dark:ring-slate-700 shadow-lg z-50 p-3">
          <div className="flex items-center justify-between mb-2">
            <div className="text-sm font-semibold">Уведомления</div>
            <button
              type="button"
              className="text-xs text-blue-600 dark:text-blue-300"
              onClick={markAllNotificationsRead}
            >
              Прочитать все
            </button>
          </div>
          {mine.length === 0 ? (
            <div className="text-sm text-slate-500 py-4 text-center">Пока пусто</div>
          ) : (
            <ul className="max-h-72 overflow-auto space-y-2">
              {mine.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => markNotificationRead(n.id)}
                    className={cn(
                      "w-full text-left rounded-xl px-3 py-2 text-sm ring-1 ring-slate-200/70 dark:ring-slate-700",
                      !n.is_read && "bg-blue-500/10",
                    )}
                  >
                    <div className="font-medium">{n.title}</div>
                    <div className="text-slate-600 dark:text-slate-300">{n.message}</div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
