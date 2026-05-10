import Link from "next/link";
import { getDb } from "@/src/db";
import { stageConfig } from "@/src/db/schema";
import { asc, eq } from "drizzle-orm";

export default async function SettingsPage() {
  const db = await getDb();
  const stages = await db
    .select()
    .from(stageConfig)
    .where(eq(stageConfig.isActive, true))
    .orderBy(asc(stageConfig.order));

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold">Settings</h1>
          <p className="mt-2 text-sm text-neutral-600">
            Export/import your data and keep local backups.
          </p>
        </div>
        <Link
          href="/"
          className="rounded-md border border-neutral-200 px-3 py-2 text-sm font-medium hover:bg-neutral-50"
        >
          Back to dashboard
        </Link>
      </div>

      <div className="mt-6 rounded-lg border border-neutral-200 p-4">
        <h2 className="text-sm font-semibold">Export</h2>
        <p className="mt-2 text-sm text-neutral-600">
          JSON includes stages, applications, and links (files are not embedded).
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <a
            className="h-9 rounded-md border border-neutral-200 px-3 text-sm font-medium leading-9 hover:bg-neutral-50"
            href="/api/export?format=json"
          >
            Download JSON
          </a>
          <a
            className="h-9 rounded-md border border-neutral-200 px-3 text-sm font-medium leading-9 hover:bg-neutral-50"
            href="/api/export?format=csv"
          >
            Download CSV
          </a>
        </div>
      </div>

      <div className="mt-4 rounded-lg border border-neutral-200 p-4">
        <h2 className="text-sm font-semibold">Import</h2>
        <p className="mt-2 text-sm text-neutral-600">
          Import a previously exported JSON/CSV file. If you choose “replace”, existing
          records will be removed first.
        </p>
        <form
          className="mt-3 flex flex-col gap-3"
          action="/api/import"
          method="post"
          encType="multipart/form-data"
        >
          <input name="file" type="file" required className="block w-full text-sm" />
          <label className="inline-flex items-center gap-2 text-sm">
            <input type="checkbox" name="replace" value="1" className="h-4 w-4" />
            Replace existing data
          </label>
          <div>
            <button className="h-9 rounded-md bg-black px-4 text-sm font-medium text-white">
              Import
            </button>
          </div>
        </form>
      </div>

      <div className="mt-4 rounded-lg border border-neutral-200 p-4">
        <h2 className="text-sm font-semibold">Pipeline stages</h2>
        <p className="mt-2 text-sm text-neutral-600">
          Current active stages (ordering used in analytics).
        </p>
        <ul className="mt-3 list-disc pl-5 text-sm">
          {stages.map((s) => (
            <li key={s.id}>
              {s.name}
              <span className="text-neutral-500"> (order {s.order})</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-4 rounded-lg border border-neutral-200 p-4">
        <h2 className="text-sm font-semibold">Backup guidance</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-neutral-700">
          <li>
            Your SQLite DB lives at <code className="rounded bg-neutral-100 px-1">data/applications.db</code>.
          </li>
          <li>
            Uploaded files (attachments) live under{" "}
            <code className="rounded bg-neutral-100 px-1">data/uploads/</code>.
          </li>
          <li>
            To fully back up, copy the entire <code className="rounded bg-neutral-100 px-1">data/</code> folder.
          </li>
        </ul>
      </div>
    </main>
  );
}

