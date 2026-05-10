import cron from "node-cron";
import { syncUpcomingReminders } from "@/src/reminders/service";

declare global {
  var __appTrackerCronStarted: boolean | undefined;
}

export function ensureReminderCronStarted() {
  if (global.__appTrackerCronStarted) return;

  // Every 5 minutes: sync reminders for the next 14 days.
  cron.schedule("*/5 * * * *", async () => {
    try {
      await syncUpcomingReminders(new Date());
    } catch {
      // Intentionally swallow to avoid crashing the server process.
    }
  });

  global.__appTrackerCronStarted = true;
}

// Start automatically on import (server runtime).
ensureReminderCronStarted();

