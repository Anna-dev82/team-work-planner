import type { Role } from "./types";

export function isAdminOrOwner(role: Role | null | undefined): boolean {
  return role === "owner" || role === "admin";
}

export function canManageTeam(role: Role | null | undefined): boolean {
  return isAdminOrOwner(role);
}

export function canManageAnyTask(role: Role | null | undefined): boolean {
  return isAdminOrOwner(role);
}

/** Any selected teammate can create a task. */
export function canCreateTask(profileId: string | null | undefined): boolean {
  return Boolean(profileId);
}

/**
 * Who can be assignees on create/edit.
 * Admin/owner — anyone; member — only self.
 */
export function resolveAssigneesForSave(params: {
  role: Role | null | undefined;
  profileId: string;
  requestedIds: string[];
}): string[] {
  if (isAdminOrOwner(params.role)) {
    return params.requestedIds.length ? params.requestedIds : [params.profileId];
  }
  return [params.profileId];
}

export function canEditTaskFields(params: {
  role: Role | null | undefined;
  profileId: string | null;
  createdBy: string | null;
}): boolean {
  if (isAdminOrOwner(params.role)) return true;
  if (!params.profileId || !params.createdBy) return false;
  return params.profileId === params.createdBy;
}

export function canDeleteTask(params: {
  role: Role | null | undefined;
  profileId: string | null;
  createdBy: string | null;
}): boolean {
  if (isAdminOrOwner(params.role)) return true;
  if (!params.profileId || !params.createdBy) return false;
  return params.profileId === params.createdBy;
}

export function canEditTaskStatus(params: {
  role: Role | null | undefined;
  profileId: string | null;
  assigneeIds: string[];
  createdBy?: string | null;
}): boolean {
  if (isAdminOrOwner(params.role)) return true;
  if (!params.profileId) return false;
  if (params.createdBy && params.profileId === params.createdBy) return true;
  return params.assigneeIds.includes(params.profileId);
}

/** Admin/owner can set member ↔ admin. Owner role is not assignable here. */
export function canAssignAdminRole(role: Role | null | undefined): boolean {
  return isAdminOrOwner(role);
}

export function canEditOwnProfile(
  role: Role | null | undefined,
  viewerId: string | null,
  targetId: string,
): boolean {
  if (isAdminOrOwner(role)) return true;
  return viewerId === targetId;
}
