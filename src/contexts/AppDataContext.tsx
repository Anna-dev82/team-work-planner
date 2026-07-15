import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type {
  AppNotification,
  AvailabilitySlot,
  Profile,
  Task,
  TaskComment,
  TaskPriority,
  TaskStatus,
  TaskWithAssignees,
  Theme,
} from "../lib/types";
import { createDemoState } from "../lib/demoData";
import { createId, createUuid } from "../lib/id";
import { isSupabaseConfigured } from "../lib/supabase/config";
import { getSupabase } from "../lib/supabase/client";
import { canCreateTask, canDeleteTask, canManageAnyTask, isAdminOrOwner, resolveAssigneesForSave } from "../lib/permissions";

const PROFILE_STORAGE_KEY = "twp_current_profile_id";

type Mode = "demo" | "live";

type AppDataContextValue = {
  mode: Mode;
  loading: boolean;
  theme: Theme;
  setTheme: (t: Theme) => void;
  profiles: Profile[];
  slots: AvailabilitySlot[];
  tasks: TaskWithAssignees[];
  comments: TaskComment[];
  notifications: AppNotification[];
  currentProfile: Profile | null;
  setCurrentProfileId: (id: string) => void;
  toast: string | null;
  showToast: (msg: string) => void;
  updateProfile: (id: string, patch: Partial<Profile>) => Promise<void>;
  replaceAvailability: (
    profileId: string,
    next: Omit<AvailabilitySlot, "id" | "created_at" | "updated_at" | "profile_id">[],
  ) => Promise<void>;
  upsertTask: (
    input: Partial<Task> & { title: string; assignee_ids: string[] },
  ) => Promise<{ ok: boolean; message?: string }>;
  deleteTask: (id: string) => Promise<void>;
  updateTaskStatus: (id: string, status: TaskStatus) => Promise<void>;
  addComment: (taskId: string, content: string) => Promise<void>;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
};

const AppDataContext = createContext<AppDataContextValue | null>(null);

function mapTaskRows(
  tasks: Task[],
  assignees: { task_id: string; profile_id: string }[],
): TaskWithAssignees[] {
  return tasks.map((t) => ({
    ...t,
    assignee_ids: assignees.filter((a) => a.task_id === t.id).map((a) => a.profile_id),
    links: Array.isArray(t.links) ? t.links : [],
  }));
}

function pickProfileId(profiles: Profile[], preferred: string | null): string | null {
  if (preferred && profiles.some((p) => p.id === preferred)) return preferred;
  const saved = localStorage.getItem(PROFILE_STORAGE_KEY);
  if (saved && profiles.some((p) => p.id === saved)) return saved;
  return profiles[0]?.id ?? null;
}

export function AppDataProvider({ children }: { children: React.ReactNode }) {
  const configured = isSupabaseConfigured();
  const [mode, setMode] = useState<Mode>(configured ? "live" : "demo");
  const [loading, setLoading] = useState(true);
  const liveReadyRef = React.useRef(false);
  const [theme, setThemeState] = useState<Theme>(() => {
    const saved = localStorage.getItem("twp_theme");
    if (saved === "light" || saved === "dark") return saved;
    return "dark";
  });
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [slots, setSlots] = useState<AvailabilitySlot[]>([]);
  const [tasks, setTasks] = useState<TaskWithAssignees[]>([]);
  const [comments, setComments] = useState<TaskComment[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [currentProfileId, setCurrentProfileIdState] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => setToast(msg), []);

  const setCurrentProfileId = useCallback((id: string) => {
    setCurrentProfileIdState(id);
    localStorage.setItem(PROFILE_STORAGE_KEY, id);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") root.classList.add("dark");
    else root.classList.remove("dark");
    // Не оставлять .dark на body — иначе светлая тема не применяется
    document.body.classList.remove("dark");
    localStorage.setItem("twp_theme", theme);
  }, [theme]);

  const enterDemo = useCallback(() => {
    // Демо только если Supabase не настроен — иначе не подменять живые данные
    if (isSupabaseConfigured()) return;
    const demo = createDemoState();
    setProfiles(demo.profiles);
    setSlots(demo.slots);
    setTasks(demo.tasks);
    setComments(demo.comments);
    setNotifications(demo.notifications);
    setCurrentProfileId(demo.currentProfileId);
    setMode("demo");
    setLoading(false);
  }, [setCurrentProfileId]);

  const loadLive = useCallback(async () => {
    const sb = getSupabase();
    if (!sb) {
      enterDemo();
      return;
    }
    setLoading(true);
    try {
      await sb.auth.signOut({ scope: "local" }).catch(() => undefined);

      const { data: profileRows, error: profilesError } = await sb
        .from("profiles")
        .select("*")
        .eq("is_active", true)
        .order("display_name");

      if (profilesError) throw profilesError;

      const mappedProfiles = (profileRows ?? []) as Profile[];

      if (mappedProfiles.length === 0) {
        showToast("В Supabase нет активных участников (или нет доступа anon к profiles).");
        setMode("live");
        setProfiles([]);
        return;
      }

      const [
        { data: slotRows, error: slotsError },
        { data: taskRows, error: tasksError },
        { data: assigneeRows, error: assigneesError },
        { data: commentRows, error: commentsError },
        { data: ntfRows, error: ntfError },
      ] = await Promise.all([
        sb.from("availability_slots").select("*"),
        sb.from("tasks").select("*").order("updated_at", { ascending: false }),
        sb.from("task_assignees").select("*"),
        sb.from("task_comments").select("*").order("created_at", { ascending: true }),
        sb.from("notifications").select("*").order("created_at", { ascending: false }),
      ]);

      // Частичные ошибки не должны сбрасывать профили в демо
      if (slotsError) console.warn("availability_slots", slotsError);
      if (tasksError) console.warn("tasks", tasksError);
      if (assigneesError) console.warn("task_assignees", assigneesError);
      if (commentsError) console.warn("task_comments", commentsError);
      if (ntfError) console.warn("notifications", ntfError);

      setProfiles(mappedProfiles);
      if (!slotsError) setSlots((slotRows ?? []) as AvailabilitySlot[]);
      if (!tasksError && !assigneesError) {
        setTasks(
          mapTaskRows(
            (taskRows ?? []) as Task[],
            (assigneeRows ?? []) as { task_id: string; profile_id: string }[],
          ),
        );
      }
      if (!commentsError) setComments((commentRows ?? []) as TaskComment[]);
      if (!ntfError) setNotifications((ntfRows ?? []) as AppNotification[]);

      setCurrentProfileIdState((prev) => {
        const nextId = pickProfileId(mappedProfiles, prev);
        if (nextId) localStorage.setItem(PROFILE_STORAGE_KEY, nextId);
        return nextId;
      });
      liveReadyRef.current = true;
      setMode("live");
    } catch (e) {
      console.error(e);
      const message =
        e && typeof e === "object" && "message" in e ? String((e as { message: string }).message) : "";
      showToast(
        message
          ? `Supabase: ${message}`
          : "Не удалось загрузить данные из Supabase",
      );
      // Не вызывать enterDemo при настроенном Supabase — не подменять Георгия на Yulia
      setMode("live");
    } finally {
      setLoading(false);
    }
  }, [enterDemo, showToast]);

  useEffect(() => {
    if (!configured) {
      enterDemo();
      return;
    }
    void loadLive();
    const sb = getSupabase();
    if (!sb) return;
    const channel = sb
      .channel("twp-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "tasks" }, () => void loadLive())
      .on("postgres_changes", { event: "*", schema: "public", table: "task_assignees" }, () => void loadLive())
      .on("postgres_changes", { event: "*", schema: "public", table: "availability_slots" }, () => void loadLive())
      .on("postgres_changes", { event: "*", schema: "public", table: "profiles" }, () => void loadLive())
      .on("postgres_changes", { event: "*", schema: "public", table: "notifications" }, () => void loadLive())
      .on("postgres_changes", { event: "*", schema: "public", table: "task_comments" }, () => void loadLive())
      .subscribe();
    return () => {
      void sb.removeChannel(channel);
    };
  }, [configured, loadLive, enterDemo]);

  const currentProfile = useMemo(
    () => profiles.find((p) => p.id === currentProfileId) ?? null,
    [profiles, currentProfileId],
  );

  const updateProfile = useCallback(
    async (id: string, patch: Partial<Profile>) => {
      const safe = { ...patch };
      if (!isAdminOrOwner(currentProfile?.role)) {
        delete safe.role;
        delete safe.is_active;
        delete safe.auth_user_id;
      } else if (safe.role === "owner" && currentProfile?.role !== "owner") {
        delete safe.role;
      }
      if (mode === "demo") {
        setProfiles((prev) =>
          prev.map((p) => (p.id === id ? { ...p, ...safe, updated_at: new Date().toISOString() } : p)),
        );
        showToast("Профиль сохранён (демо)");
        return;
      }
      const sb = getSupabase();
      if (!sb) return;
      const { error } = await sb.from("profiles").update(safe).eq("id", id);
      if (error) {
        showToast(error.message);
        return;
      }
      await loadLive();
      showToast("Профиль сохранён");
    },
    [currentProfile?.role, mode, loadLive, showToast],
  );

  const replaceAvailability = useCallback(
    async (
      profileId: string,
      next: Omit<AvailabilitySlot, "id" | "created_at" | "updated_at" | "profile_id">[],
    ) => {
      const ts = new Date().toISOString();
      if (mode === "demo") {
        setSlots((prev) => [
          ...prev.filter((s) => s.profile_id !== profileId),
          ...next.map((s) => ({
            ...s,
            id: createId("slot"),
            profile_id: profileId,
            created_at: ts,
            updated_at: ts,
          })),
        ]);
        showToast("График сохранён (демо)");
        return;
      }
      const sb = getSupabase();
      if (!sb) return;
      await sb.from("availability_slots").delete().eq("profile_id", profileId);
      if (next.length) {
        const { error } = await sb.from("availability_slots").insert(
          next.map((s) => ({ ...s, profile_id: profileId })),
        );
        if (error) {
          showToast(error.message);
          return;
        }
      }
      await loadLive();
      showToast("График сохранён");
    },
    [mode, loadLive, showToast],
  );

  const upsertTask = useCallback(
    async (input: Partial<Task> & { title: string; assignee_ids: string[] }) => {
      if (!currentProfile) {
        return { ok: false, message: "Выберите пользователя в шапке" };
      }
      const isNew = !input.id;
      if (isNew && !canCreateTask(currentProfile.id)) {
        return { ok: false, message: "Недостаточно прав" };
      }
      if (!isNew) {
        const existing = tasks.find((t) => t.id === input.id);
        const canEdit =
          canManageAnyTask(currentProfile.role) || existing?.created_by === currentProfile.id;
        if (!canEdit) {
          return { ok: false, message: "Недостаточно прав" };
        }
      }
      const assigneeIds = resolveAssigneesForSave({
        role: currentProfile.role,
        profileId: currentProfile.id,
        requestedIds: input.assignee_ids,
      });

      const ts = new Date().toISOString();
      const id = input.id ?? createUuid();
      const payload: Task = {
        id,
        title: input.title,
        description: input.description ?? null,
        department: input.department ?? null,
        status: (input.status as TaskStatus) ?? "new",
        priority: (input.priority as TaskPriority) ?? "normal",
        estimated_hours: input.estimated_hours ?? null,
        created_by: input.created_by ?? currentProfile.id,
        start_date: input.start_date ?? null,
        due_date: input.due_date ?? null,
        scheduled_date: input.scheduled_date ?? null,
        scheduled_start: input.scheduled_start ?? null,
        scheduled_end: input.scheduled_end ?? null,
        links: input.links ?? [],
        materials: input.materials ?? null,
        completed_at: input.status === "done" ? ts : input.completed_at ?? null,
        created_at: input.created_at ?? ts,
        updated_at: ts,
      };

      const nextTask: TaskWithAssignees = { ...payload, assignee_ids: assigneeIds };

      if (mode === "demo") {
        setTasks((prev) => {
          const exists = prev.some((t) => t.id === id);
          if (exists) return prev.map((t) => (t.id === id ? nextTask : t));
          return [nextTask, ...prev];
        });
        for (const pid of assigneeIds) {
          setNotifications((prev) => [
            {
              id: createId("ntf"),
              profile_id: pid,
              type: "task_assigned",
              title: "Назначена задача",
              message: `Вам назначена задача «${payload.title}»`,
              related_task_id: id,
              is_read: false,
              created_at: ts,
            },
            ...prev,
          ]);
        }
        showToast(input.id ? "Задача обновлена (демо)" : "Задача создана (демо)");
        return { ok: true };
      }

      const sb = getSupabase();
      if (!sb) return { ok: false, message: "Supabase не подключён" };

      if (input.id) {
        const { error } = await sb
          .from("tasks")
          .update({
            title: payload.title,
            description: payload.description,
            department: payload.department,
            status: payload.status,
            priority: payload.priority,
            estimated_hours: payload.estimated_hours,
            created_by: payload.created_by,
            start_date: payload.start_date,
            due_date: payload.due_date,
            scheduled_date: payload.scheduled_date,
            scheduled_start: payload.scheduled_start,
            scheduled_end: payload.scheduled_end,
            links: payload.links as unknown as object,
            materials: payload.materials,
            completed_at: payload.completed_at,
            updated_at: ts,
          })
          .eq("id", id);
        if (error) return { ok: false, message: error.message };
        await sb.from("task_assignees").delete().eq("task_id", id);
      } else {
        const { error } = await sb.from("tasks").insert({
          id,
          title: payload.title,
          description: payload.description,
          department: payload.department,
          status: payload.status,
          priority: payload.priority,
          estimated_hours: payload.estimated_hours,
          created_by: payload.created_by,
          start_date: payload.start_date,
          due_date: payload.due_date,
          scheduled_date: payload.scheduled_date,
          scheduled_start: payload.scheduled_start,
          scheduled_end: payload.scheduled_end,
          links: payload.links as unknown as object,
          materials: payload.materials,
          completed_at: payload.completed_at,
        });
        if (error) return { ok: false, message: `Задача: ${error.message}` };
      }

      if (assigneeIds.length) {
        const { error } = await sb.from("task_assignees").insert(
          assigneeIds.map((profile_id) => ({ task_id: id, profile_id })),
        );
        if (error) return { ok: false, message: `Исполнители: ${error.message}` };
      }

      setTasks((prev) => {
        const exists = prev.some((t) => t.id === id);
        if (exists) return prev.map((t) => (t.id === id ? nextTask : t));
        return [nextTask, ...prev];
      });

      for (const pid of assigneeIds) {
        const { error: ntfError } = await sb.from("notifications").insert({
          profile_id: pid,
          type: "task_assigned",
          title: "Назначена задача",
          message: `Вам назначена задача «${payload.title}»`,
          related_task_id: id,
        });
        if (ntfError) console.warn("notification insert", ntfError);
      }

      try {
        await loadLive();
      } catch (e) {
        console.error(e);
      }
      showToast(input.id ? "Задача обновлена" : "Задача создана");
      return { ok: true };
    },
    [currentProfile, mode, loadLive, showToast, tasks],
  );

  const deleteTask = useCallback(
    async (id: string) => {
      const task = tasks.find((t) => t.id === id);
      if (
        !canDeleteTask({
          role: currentProfile?.role,
          profileId: currentProfile?.id ?? null,
          createdBy: task?.created_by ?? null,
        })
      ) {
        showToast("Удалить можно только свою задачу (или нужны права admin)");
        return;
      }
      if (mode === "demo") {
        setTasks((prev) => prev.filter((t) => t.id !== id));
        showToast("Задача удалена (демо)");
        return;
      }
      const sb = getSupabase();
      if (!sb) return;
      const { error } = await sb.from("tasks").delete().eq("id", id);
      if (error) showToast(error.message);
      else {
        await loadLive();
        showToast("Задача удалена");
      }
    },
    [currentProfile, mode, loadLive, showToast, tasks],
  );

  const updateTaskStatus = useCallback(
    async (id: string, status: TaskStatus) => {
      const task = tasks.find((t) => t.id === id);
      if (!task) return;
      const can =
        canManageAnyTask(currentProfile?.role) ||
        (currentProfile &&
          (task.assignee_ids.includes(currentProfile.id) || task.created_by === currentProfile.id));
      if (!can) {
        showToast("Недостаточно прав");
        return;
      }
      const patch = {
        status,
        completed_at: status === "done" ? new Date().toISOString() : null,
        updated_at: new Date().toISOString(),
      };
      if (mode === "demo") {
        setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
        showToast("Статус обновлён (демо)");
        return;
      }
      const sb = getSupabase();
      if (!sb) return;
      const { error } = await sb.from("tasks").update(patch).eq("id", id);
      if (error) showToast(error.message);
      else {
        await loadLive();
        showToast("Статус обновлён");
      }
    },
    [tasks, currentProfile, mode, loadLive, showToast],
  );

  const addComment = useCallback(
    async (taskId: string, content: string) => {
      if (!currentProfile || !content.trim()) return;
      const row: TaskComment = {
        id: createId("cmt"),
        task_id: taskId,
        author_id: currentProfile.id,
        content: content.trim(),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      if (mode === "demo") {
        setComments((prev) => [...prev, row]);
        showToast("Комментарий добавлен (демо)");
        return;
      }
      const sb = getSupabase();
      if (!sb) return;
      const { error } = await sb.from("task_comments").insert({
        task_id: taskId,
        author_id: currentProfile.id,
        content: content.trim(),
      });
      if (error) showToast(error.message);
      else {
        await loadLive();
        showToast("Комментарий добавлен");
      }
    },
    [currentProfile, mode, loadLive, showToast],
  );

  const markNotificationRead = useCallback(
    (id: string) => {
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
      if (mode === "live") {
        const sb = getSupabase();
        void sb?.from("notifications").update({ is_read: true }).eq("id", id);
      }
    },
    [mode],
  );

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    if (mode === "live" && currentProfile) {
      const sb = getSupabase();
      void sb?.from("notifications").update({ is_read: true }).eq("profile_id", currentProfile.id);
    }
  }, [mode, currentProfile]);

  const value: AppDataContextValue = {
    mode,
    loading,
    theme,
    setTheme: setThemeState,
    profiles,
    slots,
    tasks,
    comments,
    notifications,
    currentProfile,
    setCurrentProfileId,
    toast,
    showToast,
    updateProfile,
    replaceAvailability,
    upsertTask,
    deleteTask,
    updateTaskStatus,
    addComment,
    markNotificationRead,
    markAllNotificationsRead,
  };

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData() {
  const ctx = useContext(AppDataContext);
  if (!ctx) throw new Error("useAppData must be used within AppDataProvider");
  return ctx;
}
