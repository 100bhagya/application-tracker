import Link from "next/link";
import { notFound } from "next/navigation";
import { getDb } from "@/src/db";
import {
  applications,
  applicationFiles,
  applicationLinks,
  stageConfig
} from "@/src/db/schema";
import { and, asc, eq } from "drizzle-orm";
import { updateApplication, addApplicationLink } from "@/src/applications/actions";

function toDateInputValue(d?: Date | null) {
  if (!d) return "";
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export default async function ApplicationDetailPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const applicationId = Number(id);
  if (!Number.isFinite(applicationId)) notFound();

  const db = await getDb();
  const stages = await db
    .select()
    .from(stageConfig)
    .where(eq(stageConfig.isActive, true))
    .orderBy(asc(stageConfig.order));

  const app = await db
    .select()
    .from(applications)
    .where(eq(applications.id, applicationId))
    .limit(1);

  const application = app[0];
  if (!application) notFound();

  const links = await db
    .select()
    .from(applicationLinks)
    .where(eq(applicationLinks.applicationId, applicationId))
    .orderBy(asc(applicationLinks.id));

  const files = await db
    .select()
    .from(applicationFiles)
    .where(eq(applicationFiles.applicationId, applicationId))
    .orderBy(asc(applicationFiles.id));

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold">
            {application.company} · {application.role}
          </h1>
          <p className="mt-2 text-sm text-neutral-600">
            Edit details, manage links/files, set follow-ups.
          </p>
        </div>
        <Link
          href="/applications"
          className="rounded-md border border-neutral-200 px-3 py-2 text-sm font-medium hover:bg-neutral-50"
        >
          Back to list
        </Link>
      </div>

      <div className="mt-6 rounded-lg border border-neutral-200 p-4">
        <h2 className="text-sm font-semibold">Details</h2>
        <form
          className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-6"
          action={updateApplication}
        >
          <input type="hidden" name="applicationId" value={String(applicationId)} />

          <div className="md:col-span-3">
            <label className="text-xs font-medium text-neutral-700">Company</label>
            <input
              name="company"
              required
              defaultValue={application.company}
              className="mt-1 h-9 w-full rounded-md border border-neutral-200 px-3 text-sm"
            />
          </div>
          <div className="md:col-span-3">
            <label className="text-xs font-medium text-neutral-700">Role</label>
            <input
              name="role"
              required
              defaultValue={application.role}
              className="mt-1 h-9 w-full rounded-md border border-neutral-200 px-3 text-sm"
            />
          </div>

          <div className="md:col-span-3">
            <label className="text-xs font-medium text-neutral-700">Location</label>
            <input
              name="location"
              defaultValue={application.location ?? ""}
              className="mt-1 h-9 w-full rounded-md border border-neutral-200 px-3 text-sm"
            />
          </div>
          <div className="md:col-span-3">
            <label className="text-xs font-medium text-neutral-700">Job URL</label>
            <input
              name="jobUrl"
              defaultValue={application.jobUrl ?? ""}
              className="mt-1 h-9 w-full rounded-md border border-neutral-200 px-3 text-sm"
            />
          </div>

          <div className="md:col-span-2">
            <label className="text-xs font-medium text-neutral-700">Stage</label>
            <select
              name="stageId"
              defaultValue={String(application.stageId)}
              className="mt-1 h-9 w-full rounded-md border border-neutral-200 px-3 text-sm"
            >
              {stages.map((s) => (
                <option key={s.id} value={String(s.id)}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="text-xs font-medium text-neutral-700">Applied</label>
            <input
              type="date"
              name="appliedDate"
              defaultValue={toDateInputValue(application.appliedDate)}
              className="mt-1 h-9 w-full rounded-md border border-neutral-200 px-3 text-sm"
            />
          </div>
          <div className="md:col-span-2">
            <label className="text-xs font-medium text-neutral-700">Follow-up</label>
            <input
              type="date"
              name="followUpDate"
              defaultValue={toDateInputValue(application.followUpDate)}
              className="mt-1 h-9 w-full rounded-md border border-neutral-200 px-3 text-sm"
            />
          </div>

          <div className="md:col-span-2">
            <label className="text-xs font-medium text-neutral-700">Salary min</label>
            <input
              name="salaryMin"
              inputMode="numeric"
              defaultValue={application.salaryMin ?? ""}
              className="mt-1 h-9 w-full rounded-md border border-neutral-200 px-3 text-sm"
            />
          </div>
          <div className="md:col-span-2">
            <label className="text-xs font-medium text-neutral-700">Salary max</label>
            <input
              name="salaryMax"
              inputMode="numeric"
              defaultValue={application.salaryMax ?? ""}
              className="mt-1 h-9 w-full rounded-md border border-neutral-200 px-3 text-sm"
            />
          </div>
          <div className="flex items-end md:col-span-2">
            <label className="inline-flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                name="isRemote"
                value="1"
                defaultChecked={application.isRemote}
                className="h-4 w-4"
              />
              Remote
            </label>
          </div>

          <div className="md:col-span-6">
            <label className="text-xs font-medium text-neutral-700">Notes</label>
            <textarea
              name="notes"
              defaultValue={application.notes ?? ""}
              className="mt-1 min-h-24 w-full rounded-md border border-neutral-200 px-3 py-2 text-sm"
              placeholder="Interview loops, contacts, resume version, etc."
            />
          </div>

          <div className="flex items-center justify-end gap-3 md:col-span-6">
            <button className="h-9 rounded-md bg-black px-4 text-sm font-medium text-white">
              Save
            </button>
          </div>
        </form>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-lg border border-neutral-200 p-4">
          <h2 className="text-sm font-semibold">Links</h2>
          <form className="mt-3 flex gap-2" action={addApplicationLink}>
            <input type="hidden" name="applicationId" value={String(applicationId)} />
            <input
              name="label"
              placeholder="Label (optional)"
              className="h-9 w-40 rounded-md border border-neutral-200 px-3 text-sm"
            />
            <input
              name="url"
              required
              placeholder="https://…"
              className="h-9 flex-1 rounded-md border border-neutral-200 px-3 text-sm"
            />
            <button className="h-9 rounded-md border border-neutral-200 px-3 text-sm font-medium hover:bg-neutral-50">
              Add
            </button>
          </form>

          <ul className="mt-3 space-y-2">
            {links.map((l) => (
              <li key={l.id} className="flex items-center justify-between gap-3">
                <a
                  href={l.url}
                  target="_blank"
                  rel="noreferrer"
                  className="truncate text-sm underline decoration-neutral-300 underline-offset-2 hover:text-black"
                  title={l.url}
                >
                  {l.label ? `${l.label}: ` : ""}
                  {l.url}
                </a>
                <form
                  action={async () => {
                    "use server";
                    const { deleteApplicationLink } = await import(
                      "@/src/applications/actions"
                    );
                    await deleteApplicationLink({
                      applicationId,
                      linkId: l.id
                    });
                  }}
                >
                  <button className="h-8 rounded-md border border-neutral-200 px-2 text-xs font-medium hover:bg-neutral-50">
                    Remove
                  </button>
                </form>
              </li>
            ))}
            {links.length === 0 ? (
              <li className="text-sm text-neutral-600">No links yet.</li>
            ) : null}
          </ul>
        </div>

        <div className="rounded-lg border border-neutral-200 p-4">
          <h2 className="text-sm font-semibold">Files</h2>
          <form
            className="mt-3 flex items-center gap-2"
            action="/api/upload"
            method="post"
            encType="multipart/form-data"
          >
            <input type="hidden" name="applicationId" value={String(applicationId)} />
            <input
              name="file"
              type="file"
              className="block w-full text-sm"
              required
            />
            <button className="h-9 rounded-md border border-neutral-200 px-3 text-sm font-medium hover:bg-neutral-50">
              Upload
            </button>
          </form>

          <ul className="mt-3 space-y-2">
            {files.map((f) => (
              <li key={f.id} className="flex items-center justify-between gap-3">
                <a
                  href={`/api/files/${f.id}`}
                  className="truncate text-sm underline decoration-neutral-300 underline-offset-2 hover:text-black"
                  title={f.originalName}
                >
                  {f.originalName}
                </a>
                <span className="text-xs text-neutral-600">
                  {Math.round(f.sizeBytes / 1024)} KB
                </span>
              </li>
            ))}
            {files.length === 0 ? (
              <li className="text-sm text-neutral-600">No files uploaded.</li>
            ) : null}
          </ul>
        </div>
      </div>
    </main>
  );
}

