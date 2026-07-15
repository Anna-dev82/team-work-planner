import type {
  AppNotification,
  AvailabilitySlot,
  Profile,
  Role,
  Task,
  TaskAssignee,
  TaskComment,
  TaskWithAssignees,
} from "./types";
import { createId } from "./id";
import { formatISODate, addDays } from "./date";

const NOW = () => new Date().toISOString();

const SEED_PROFILES: Array<{
  id: string;
  display_name: string;
  first_name: string | null;
  last_name: string | null;
  job_title: string | null;
  department: string | null;
  role: Role;
  timezone: string;
}> = [
  { id: "11111111-1111-4111-8111-111111111101", display_name: "Анна Емельянова", first_name: "Анна", last_name: "Емельянова", job_title: "Вайб-кодер", department: "Engineering", role: "owner", timezone: "Europe/Moscow" },
  { id: "11111111-1111-4111-8111-111111111102", display_name: "Алексей Ханипов", first_name: "Алексей", last_name: "Ханипов", job_title: "Разработка", department: "Engineering", role: "admin", timezone: "Europe/Moscow" },
  { id: "11111111-1111-4111-8111-111111111103", display_name: "Астафьев Алексей", first_name: "Алексей", last_name: "Астафьев", job_title: "Разработка", department: "Engineering", role: "member", timezone: "Europe/Moscow" },
  { id: "11111111-1111-4111-8111-111111111104", display_name: "Виктор", first_name: "Виктор", last_name: null, job_title: "Дизайн", department: "Design", role: "member", timezone: "Europe/Moscow" },
  { id: "11111111-1111-4111-8111-111111111105", display_name: "Алексей", first_name: "Алексей", last_name: null, job_title: "Контент", department: "Content", role: "member", timezone: "Europe/Moscow" },
  { id: "11111111-1111-4111-8111-111111111106", display_name: "Alex J", first_name: "Alex", last_name: "J", job_title: "Продукт", department: "Product", role: "member", timezone: "Europe/Berlin" },
  { id: "11111111-1111-4111-8111-111111111107", display_name: "Лилия", first_name: "Лилия", last_name: null, job_title: "Маркетинг", department: "Marketing", role: "member", timezone: "Europe/Moscow" },
  { id: "11111111-1111-4111-8111-111111111108", display_name: "Mike Grigorev", first_name: "Mike", last_name: "Grigorev", job_title: "Разработка", department: "Engineering", role: "member", timezone: "Europe/Moscow" },
  { id: "11111111-1111-4111-8111-111111111109", display_name: "Sergey Tsygankov", first_name: "Sergey", last_name: "Tsygankov", job_title: "Аналитика", department: "Analytics", role: "member", timezone: "Europe/Moscow" },
  { id: "11111111-1111-4111-8111-111111111110", display_name: "Nikita Klotsman", first_name: "Nikita", last_name: "Klotsman", job_title: "Разработка", department: "Engineering", role: "member", timezone: "Europe/Moscow" },
  { id: "11111111-1111-4111-8111-111111111111", display_name: "Ш.А.", first_name: null, last_name: null, job_title: "Поддержка", department: "Support", role: "member", timezone: "Europe/Moscow" },
  { id: "11111111-1111-4111-8111-111111111112", display_name: "Георгий", first_name: "Георгий", last_name: null, job_title: "HR", department: "People", role: "member", timezone: "Europe/Moscow" },
  { id: "11111111-1111-4111-8111-111111111113", display_name: "Eugene", first_name: "Eugene", last_name: null, job_title: "Разработка", department: "Engineering", role: "admin", timezone: "Europe/Moscow" },
];

const EUGENE_ID = "11111111-1111-4111-8111-111111111113";

function toProfile(p: (typeof SEED_PROFILES)[number]): Profile {
  const ts = NOW();
  return {
    ...p,
    auth_user_id: null,
    avatar_url: null,
    email: null,
    telegram: null,
    note: null,
    is_active: p.id !== EUGENE_ID,
    created_at: ts,
    updated_at: ts,
  };
}

function defaultSlots(profileId: string): AvailabilitySlot[] {
  const ts = NOW();
  const base = [
    { weekday: 0, start_time: "18:00", end_time: "22:00", max_hours: 4, note: "Вечер" },
    { weekday: 2, start_time: "10:00", end_time: "13:00", max_hours: 3, note: null },
    { weekday: 2, start_time: "18:00", end_time: "20:00", max_hours: 2, note: null },
    { weekday: 4, start_time: "09:00", end_time: "13:00", max_hours: 4, note: null },
  ];
  return base.map((s) => ({
    id: createId("slot"),
    profile_id: profileId,
    ...s,
    created_at: ts,
    updated_at: ts,
  }));
}

export type DemoState = {
  profiles: Profile[];
  slots: AvailabilitySlot[];
  tasks: TaskWithAssignees[];
  assignees: TaskAssignee[];
  comments: TaskComment[];
  notifications: AppNotification[];
  currentProfileId: string;
};

export function createDemoState(): DemoState {
  const profiles = SEED_PROFILES.map(toProfile).filter((p) => p.is_active);
  const slots = profiles.flatMap((p) => defaultSlots(p.id));
  const today = formatISODate(new Date());
  const tomorrow = formatISODate(addDays(new Date(), 1));
  const ownerId = profiles[0].id;
  const adminId = profiles[1].id;
  const memberId = profiles[2].id;

  const rawTasks: Task[] = [
    {
      id: createId("task"),
      title: "Собрать онбординг команды",
      description: "Чеклист и доступ к инструментам",
      department: "Operations",
      status: "in_progress",
      priority: "high",
      estimated_hours: 3,
      created_by: ownerId,
      start_date: today,
      due_date: tomorrow,
      scheduled_date: today,
      scheduled_start: "18:00",
      scheduled_end: "21:00",
      links: [{ label: "Notion", url: "https://notion.so" }],
      materials: null,
      completed_at: null,
      created_at: NOW(),
      updated_at: NOW(),
    },
    {
      id: createId("task"),
      title: "Обновить лендинг",
      description: null,
      department: "Engineering",
      status: "planned",
      priority: "normal",
      estimated_hours: 4,
      created_by: adminId,
      start_date: today,
      due_date: formatISODate(addDays(new Date(), 3)),
      scheduled_date: tomorrow,
      scheduled_start: "10:00",
      scheduled_end: "14:00",
      links: [],
      materials: null,
      completed_at: null,
      created_at: NOW(),
      updated_at: NOW(),
    },
    {
      id: createId("task"),
      title: "Дизайн карточек профиля",
      description: "Варианты аватаров и статусов",
      department: "Design",
      status: "review",
      priority: "urgent",
      estimated_hours: 2,
      created_by: ownerId,
      start_date: today,
      due_date: today,
      scheduled_date: today,
      scheduled_start: "19:00",
      scheduled_end: "21:00",
      links: [],
      materials: null,
      completed_at: null,
      created_at: NOW(),
      updated_at: NOW(),
    },
  ];

  const assigneePairs: Array<[string, string]> = [
    [rawTasks[0].id, ownerId],
    [rawTasks[1].id, memberId],
    [rawTasks[1].id, adminId],
    [rawTasks[2].id, profiles[3].id],
  ];

  const assignees: TaskAssignee[] = assigneePairs.map(([task_id, profile_id]) => ({
    id: createId("asg"),
    task_id,
    profile_id,
    assigned_at: NOW(),
  }));

  const tasks: TaskWithAssignees[] = rawTasks.map((t) => ({
    ...t,
    assignee_ids: assignees.filter((a) => a.task_id === t.id).map((a) => a.profile_id),
  }));

  const notifications: AppNotification[] = [
    {
      id: createId("ntf"),
      profile_id: ownerId,
      type: "task_assigned",
      title: "Назначена задача",
      message: 'Вам назначена задача «Собрать онбординг команды»',
      related_task_id: rawTasks[0].id,
      is_read: false,
      created_at: NOW(),
    },
  ];

  return {
    profiles,
    slots,
    tasks,
    assignees,
    comments: [],
    notifications,
    currentProfileId: ownerId,
  };
}
