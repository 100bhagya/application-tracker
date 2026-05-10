"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { markReminderNotifiedAction } from "@/src/reminders/actions";

type Reminder = {
  id: number;
  dueAt: Date;
  notifiedAt: Date | null;
  company: string;
  role: string;
};

const STORAGE_KEY = "appTracker.notifications.enabled";

export function ReminderNotifier({ reminders }: { reminders: Reminder[] }) {
  const [enabled, setEnabled] = useState(false);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    setEnabled(localStorage.getItem(STORAGE_KEY) === "1");
  }, []);

  const dueNow = useMemo(() => {
    const now = Date.now();
    return reminders.filter(
      (r) => !r.notifiedAt && new Date(r.dueAt).getTime() <= now
    );
  }, [reminders]);

  useEffect(() => {
    if (!enabled) return;
    if (typeof Notification === "undefined") return;
    if (Notification.permission !== "granted") return;
    if (dueNow.length === 0) return;

    for (const r of dueNow) {
      try {
        new Notification("Follow-up due", {
          body: `${r.company} · ${r.role}`
        });
      } catch {
        // ignore
      }

      startTransition(async () => {
        await markReminderNotifiedAction({ reminderId: r.id });
      });
    }
  }, [enabled, dueNow, startTransition]);

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        className="h-9 rounded-md border border-neutral-200 px-3 text-sm font-medium hover:bg-neutral-50 disabled:opacity-60"
        disabled={pending}
        onClick={async () => {
          if (typeof Notification === "undefined") return;
          const perm = await Notification.requestPermission();
          const ok = perm === "granted";
          localStorage.setItem(STORAGE_KEY, ok ? "1" : "0");
          setEnabled(ok);
        }}
      >
        {enabled ? "Notifications on" : "Enable notifications"}
      </button>
    </div>
  );
}

