export type Theme = "light" | "dark";

export type Role = "owner" | "admin" | "member";

export type TaskStatus =
  | "new"
  | "planned"
  | "in_progress"
  | "review"
  | "done"
  | "deferred"
  | "cancelled";

export type TaskPriority = "low" | "normal" | "high" | "urgent";

export type Profile = {
  id: string;
  auth_user_id: string | null;
  display_name: string;
  first_name: string | null;
  last_name: string | null;
  job_title: string | null;
  department: string | null;
  avatar_url: string | null;
  email: string | null;
  telegram: string | null;
  timezone: string;
  note: string | null;
  role: Role;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type AvailabilitySlot = {
  id: string;
  profile_id: string;
  weekday: number; // 0=Mon … 6=Sun
  start_time: string; // HH:mm or HH:mm:ss
  end_time: string;
  max_hours: number | null;
  note: string | null;
  created_at: string;
  updated_at: string;
};

export type TaskLink = {
  label?: string;
  url: string;
};

export type Task = {
  id: string;
  title: string;
  description: string | null;
  department: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  estimated_hours: number | null;
  created_by: string | null;
  start_date: string | null;
  due_date: string | null;
  scheduled_date: string | null;
  scheduled_start: string | null;
  scheduled_end: string | null;
  links: TaskLink[];
  materials: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
};

export type TaskAssignee = {
  id: string;
  task_id: string;
  profile_id: string;
  assigned_at: string;
};

export type TaskComment = {
  id: string;
  task_id: string;
  author_id: string;
  content: string;
  created_at: string;
  updated_at: string;
};

export type AppNotification = {
  id: string;
  profile_id: string;
  type: string;
  title: string;
  message: string;
  related_task_id: string | null;
  is_read: boolean;
  created_at: string;
};

export type TaskWithAssignees = Task & {
  assignee_ids: string[];
};

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  new: "Новая",
  planned: "Запланирована",
  in_progress: "В работе",
  review: "На проверке",
  done: "Выполнена",
  deferred: "Отложена",
  cancelled: "Отменена",
};

export const TASK_PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: "Низкий",
  normal: "Обычный",
  high: "Высокий",
  urgent: "Срочный",
};

export const ROLE_LABELS: Record<Role, string> = {
  owner: "Owner",
  admin: "Admin",
  member: "Участник",
};

export const WEEKDAY_LABELS = [
  "Понедельник",
  "Вторник",
  "Среда",
  "Четверг",
  "Пятница",
  "Суббота",
  "Воскресенье",
] as const;

export const ACTIVE_TASK_STATUSES: TaskStatus[] = [
  "new",
  "planned",
  "in_progress",
  "review",
];
