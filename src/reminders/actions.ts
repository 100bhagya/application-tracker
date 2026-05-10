"use server";

import { revalidatePath } from "next/cache";
import { dismissReminder, markReminderNotified, syncUpcomingReminders } from "./service";

export async function syncRemindersAction() {
  await syncUpcomingReminders(new Date());
  revalidatePath("/");
}

export async function dismissReminderAction(formData: FormData) {
  const reminderIdRaw = String(formData.get("reminderId") ?? "");
  const reminderId = Number(reminderIdRaw);
  if (!Number.isFinite(reminderId)) return;
  await dismissReminder(reminderId);
  revalidatePath("/");
}

export async function markReminderNotifiedAction(input: { reminderId: number }) {
  await markReminderNotified(input.reminderId);
  revalidatePath("/");
}

