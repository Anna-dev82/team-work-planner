import React, { useEffect, useState } from "react";
import { useAppData } from "../contexts/AppDataContext";
import { Card } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import { Button } from "../components/ui/button";
import { AvatarCircle } from "../components/AvatarCircle";
import { ROLE_LABELS } from "../lib/types";
import { isAdminOrOwner } from "../lib/permissions";

export function ProfilePage() {
  const { currentProfile, updateProfile, showToast } = useAppData();
  const [form, setForm] = useState({
    display_name: "",
    first_name: "",
    last_name: "",
    job_title: "",
    department: "",
    telegram: "",
    timezone: "Europe/Moscow",
    note: "",
    avatar_url: "",
  });

  useEffect(() => {
    if (!currentProfile) return;
    setForm({
      display_name: currentProfile.display_name,
      first_name: currentProfile.first_name ?? "",
      last_name: currentProfile.last_name ?? "",
      job_title: currentProfile.job_title ?? "",
      department: currentProfile.department ?? "",
      telegram: currentProfile.telegram ?? "",
      timezone: currentProfile.timezone,
      note: currentProfile.note ?? "",
      avatar_url: currentProfile.avatar_url ?? "",
    });
  }, [currentProfile]);

  if (!currentProfile) {
    return <Card className="p-8 text-center text-slate-500">Сначала войдите или откройте демо-режим</Card>;
  }

  async function onSave(e: React.FormEvent) {
    e.preventDefault();
    if (!form.display_name.trim()) {
      showToast("Укажите отображаемое имя");
      return;
    }
    await updateProfile(currentProfile.id, {
      display_name: form.display_name.trim(),
      first_name: form.first_name.trim() || null,
      last_name: form.last_name.trim() || null,
      job_title: form.job_title.trim() || null,
      department: form.department.trim() || null,
      telegram: form.telegram.trim() || null,
      timezone: form.timezone.trim() || "Europe/Moscow",
      note: form.note.trim() || null,
      avatar_url: form.avatar_url.trim() || null,
    });
  }

  return (
    <div className="space-y-4 max-w-2xl">
      <div>
        <h1 className="text-2xl font-semibold">Мой профиль</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Роль: {ROLE_LABELS[currentProfile.role]}
          {!isAdminOrOwner(currentProfile.role)
            ? " · системную роль менять нельзя"
            : ""}
        </p>
      </div>

      <Card className="p-5">
        <form className="space-y-4" onSubmit={(e) => void onSave(e)}>
          <div className="flex items-center gap-4">
            <AvatarCircle name={form.display_name || "?"} url={form.avatar_url || null} size="lg" />
            <div className="flex-1">
              <Label htmlFor="avatar_url">URL аватара</Label>
              <Input
                id="avatar_url"
                value={form.avatar_url}
                onChange={(e) => setForm((f) => ({ ...f, avatar_url: e.target.value }))}
                placeholder="Пока можно вставить ссылку; Storage настраивается в Supabase"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Отображаемое имя" id="display_name" value={form.display_name} onChange={(v) => setForm((f) => ({ ...f, display_name: v }))} required />
            <Field label="Имя" id="first_name" value={form.first_name} onChange={(v) => setForm((f) => ({ ...f, first_name: v }))} />
            <Field label="Фамилия" id="last_name" value={form.last_name} onChange={(v) => setForm((f) => ({ ...f, last_name: v }))} />
            <Field label="Должность" id="job_title" value={form.job_title} onChange={(v) => setForm((f) => ({ ...f, job_title: v }))} />
            <Field label="Направление" id="department" value={form.department} onChange={(v) => setForm((f) => ({ ...f, department: v }))} />
            <Field label="Telegram" id="telegram" value={form.telegram} onChange={(v) => setForm((f) => ({ ...f, telegram: v }))} />
            <Field label="Часовой пояс" id="timezone" value={form.timezone} onChange={(v) => setForm((f) => ({ ...f, timezone: v }))} />
          </div>

          <div>
            <Label htmlFor="note">Комментарий</Label>
            <Textarea
              id="note"
              value={form.note}
              onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
              rows={3}
            />
          </div>

          <Button type="submit">Сохранить</Button>
        </form>
      </Card>
    </div>
  );
}

function Field({
  label,
  id,
  value,
  onChange,
  required,
}: {
  label: string;
  id: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
}) {
  return (
    <div>
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} value={value} onChange={(e) => onChange(e.target.value)} required={required} />
    </div>
  );
}
