import { and, eq, gt, isNotNull, isNull, lt } from "drizzle-orm";
import { getDb } from "@/src/db";
import { applications, reminders } from "@/src/db/schema";

const UPCOMING_WINDOW_DAYS = 7;

export async function syncUpcomingReminders(now = new Date()) {
  const db = await getDb();
  const windowStart = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const windowEnd = new Date(
    now.getTime() + UPCOMING_WINDOW_DAYS * 24 * 60 * 60 * 1000
  );

  const dueApps = await db
    .select({
      applicationId: applications.id,
      dueAt: applications.followUpDate
    })
    .from(applications)
    .where(
      and(
        eq(applications.isArchived, false),
        isNotNull(applications.followUpDate),
        gt(applications.followUpDate, windowStart),
        lt(applications.followUpDate, windowEnd),
        gt(applications.followUpDate, new Date(0))
      )
    );

  // Insert reminders for follow-up dates we haven't seen before.
  for (const a of dueApps) {
    if (!a.dueAt) continue;
    await db
      .insert(reminders)
      .values({
        applicationId: a.applicationId,
        dueAt: a.dueAt,
        status: "pending",
        createdAt: now
      })
      .onConflictDoNothing();
  }
}

export async function listPendingReminders(now = new Date()) {
  const db = await getDb();
  const windowEnd = new Date(now.getTime() + UPCOMING_WINDOW_DAYS * 24 * 60 * 60 * 1000);

  return db
    .select({
      id: reminders.id,
      applicationId: reminders.applicationId,
      dueAt: reminders.dueAt,
      status: reminders.status,
      notifiedAt: reminders.notifiedAt,
      company: applications.company,
      role: applications.role
    })
    .from(reminders)
    .innerJoin(applications, eq(applications.id, reminders.applicationId))
    .where(
      and(
        eq(reminders.status, "pending"),
        gt(reminders.dueAt, new Date(0)),
        lt(reminders.dueAt, windowEnd),
        eq(applications.isArchived, false)
      )
    )
    .orderBy(reminders.dueAt);
}

export async function dismissReminder(reminderId: number) {
  const db = await getDb();
  await db
    .update(reminders)
    .set({ status: "dismissed", dismissedAt: new Date() })
    .where(eq(reminders.id, reminderId));
}

export async function markReminderNotified(reminderId: number) {
  const db = await getDb();
  await db
    .update(reminders)
    .set({ notifiedAt: new Date() })
    .where(and(eq(reminders.id, reminderId), isNull(reminders.notifiedAt)));
}

