import Link from "next/link";
import { syncUpcomingReminders, listPendingReminders } from "@/src/reminders/service";
import { dismissReminderAction } from "@/src/reminders/actions";
import { ReminderNotifier } from "@/components/reminder-notifier";

export default async function HomePage() {
  // Keep dashboard reminders fresh on load.
  await syncUpcomingReminders(new Date());
  const reminders = await listPendingReminders(new Date());

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Application Tracker</h1>
          <p className="mt-2 text-sm text-neutral-600">
            Track applications, manage follow-ups, and see progress over time.
          </p>
        </div>
        <ReminderNotifier reminders={reminders} />
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <Link
          href="/applications"
          className="rounded-md bg-black px-4 py-2 text-sm font-medium text-white"
        >
          View applications
        </Link>
        <Link
          href="/analytics"
          className="rounded-md border border-neutral-200 px-4 py-2 text-sm font-medium"
        >
          Analytics
        </Link>
        <Link
          href="/settings"
          className="rounded-md border border-neutral-200 px-4 py-2 text-sm font-medium"
        >
          Settings
        </Link>
      </div>

      <div className="mt-8 rounded-lg border border-neutral-200">
        <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-3">
          <h2 className="text-sm font-semibold">Due soon</h2>
          <p className="text-xs text-neutral-600">
            Next 7 days • {reminders.length} pending
          </p>
        </div>
        <ul className="divide-y divide-neutral-200">
          {reminders.map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-4 px-4 py-3">
              <div className="min-w-0">
                <Link
                  href={`/applications/${r.applicationId}`}
                  className="truncate text-sm font-medium hover:underline"
                >
                  {r.company} · {r.role}
                </Link>
                <div className="text-xs text-neutral-600">
                  Follow-up: {new Date(r.dueAt).toLocaleDateString()}
                </div>
              </div>
              <form action={dismissReminderAction}>
                <input type="hidden" name="reminderId" value={String(r.id)} />
                <button className="h-8 rounded-md border border-neutral-200 px-2 text-xs font-medium hover:bg-neutral-50">
                  Dismiss
                </button>
              </form>
            </li>
          ))}
          {reminders.length === 0 ? (
            <li className="px-4 py-10 text-center text-sm text-neutral-600">
              No reminders due soon.
            </li>
          ) : null}
        </ul>
      </div>
    </main>
  );
}

