import Link from "next/link";
import { getDb } from "@/src/db";
import { applications, stageConfig } from "@/src/db/schema";
import { and, desc, eq, like, or, sql } from "drizzle-orm";
import { CreateApplicationForm } from "@/components/create-application-form";
import { ApplicationRowActions } from "@/components/application-row-actions";

type SearchParams = Record<string, string | string[] | undefined>;

function first(v: string | string[] | undefined) {
  return Array.isArray(v) ? v[0] : v;
}

export default async function ApplicationsPage({
  searchParams
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const q = (first(sp.q) ?? "").trim();
  const stageIdRaw = (first(sp.stageId) ?? "").trim();
  const includeArchived = first(sp.archived) === "1";
  const stageId = stageIdRaw ? Number(stageIdRaw) : undefined;

  const db = await getDb();
  const stages = await db
    .select()
    .from(stageConfig)
    .where(eq(stageConfig.isActive, true))
    .orderBy(stageConfig.order);

  const where = and(
    includeArchived ? undefined : eq(applications.isArchived, false),
    stageId ? eq(applications.stageId, stageId) : undefined,
    q
      ? or(
          like(applications.company, `%${q}%`),
          like(applications.role, `%${q}%`),
          like(sql`coalesce(${applications.location}, '')`, `%${q}%`)
        )
      : undefined
  );

  const rows = await db
    .select({
      id: applications.id,
      company: applications.company,
      role: applications.role,
      location: applications.location,
      jobUrl: applications.jobUrl,
      followUpDate: applications.followUpDate,
      appliedDate: applications.appliedDate,
      isRemote: applications.isRemote,
      isArchived: applications.isArchived,
      stageId: applications.stageId,
      stageName: stageConfig.name,
      stageOrder: stageConfig.order
    })
    .from(applications)
    .innerJoin(stageConfig, eq(applications.stageId, stageConfig.id))
    .where(where)
    .orderBy(desc(applications.updatedAt));

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold">Applications</h1>
          <p className="mt-2 text-sm text-neutral-600">
            Create, filter, and update pipeline stages.
          </p>
        </div>
        <Link
          href="/analytics"
          className="rounded-md border border-neutral-200 px-3 py-2 text-sm font-medium hover:bg-neutral-50"
        >
          View analytics
        </Link>
      </div>

      <div className="mt-6 rounded-lg border border-neutral-200 p-4">
        <h2 className="text-sm font-semibold">Add application</h2>
        <CreateApplicationForm stages={stages} />
      </div>

      <form className="mt-6 flex flex-wrap items-end gap-3" method="get">
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-neutral-700" htmlFor="q">
            Search
          </label>
          <input
            id="q"
            name="q"
            defaultValue={q}
            placeholder="Company, role, location…"
            className="h-9 w-64 rounded-md border border-neutral-200 px-3 text-sm"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label
            className="text-xs font-medium text-neutral-700"
            htmlFor="stageId"
          >
            Stage
          </label>
          <select
            id="stageId"
            name="stageId"
            defaultValue={stageIdRaw}
            className="h-9 w-48 rounded-md border border-neutral-200 px-3 text-sm"
          >
            <option value="">All stages</option>
            {stages.map((s) => (
              <option key={s.id} value={String(s.id)}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            name="archived"
            value="1"
            defaultChecked={includeArchived}
            className="h-4 w-4"
          />
          Include archived
        </label>

        <button className="h-9 rounded-md bg-black px-4 text-sm font-medium text-white">
          Apply
        </button>
        <Link
          href="/applications"
          className="h-9 rounded-md border border-neutral-200 px-4 text-sm font-medium leading-9 hover:bg-neutral-50"
        >
          Reset
        </Link>
      </form>

      <div className="mt-4 overflow-x-auto rounded-lg border border-neutral-200">
        <table className="min-w-full border-collapse text-sm">
          <thead className="bg-neutral-50 text-left text-xs text-neutral-600">
            <tr>
              <th className="px-3 py-2">Company</th>
              <th className="px-3 py-2">Role</th>
              <th className="px-3 py-2">Stage</th>
              <th className="px-3 py-2">Follow-up</th>
              <th className="px-3 py-2">Links</th>
              <th className="px-3 py-2 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-neutral-200">
                <td className="px-3 py-2">
                  <Link
                    href={`/applications/${r.id}`}
                    className="font-medium hover:underline"
                  >
                    {r.company}
                  </Link>
                  {r.location ? (
                    <div className="text-xs text-neutral-600">{r.location}</div>
                  ) : null}
                </td>
                <td className="px-3 py-2">{r.role}</td>
                <td className="px-3 py-2">
                  <ApplicationRowActions
                    applicationId={r.id}
                    currentStageId={r.stageId}
                    stages={stages}
                    archived={r.isArchived}
                  />
                </td>
                <td className="px-3 py-2">
                  {r.followUpDate ? (
                    <span>
                      {new Date(r.followUpDate).toLocaleDateString()}
                    </span>
                  ) : (
                    <span className="text-neutral-400">—</span>
                  )}
                </td>
                <td className="px-3 py-2">
                  {r.jobUrl ? (
                    <a
                      href={r.jobUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-neutral-700 underline decoration-neutral-300 underline-offset-2 hover:text-black"
                    >
                      Job post
                    </a>
                  ) : (
                    <span className="text-neutral-400">—</span>
                  )}
                </td>
                <td className="px-3 py-2 text-right">
                  <Link
                    href={`/applications/${r.id}`}
                    className="rounded-md border border-neutral-200 px-3 py-1.5 text-xs font-medium hover:bg-neutral-50"
                  >
                    Open
                  </Link>
                </td>
              </tr>
            ))}
            {rows.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-3 py-10 text-center text-sm text-neutral-600"
                >
                  No applications found.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </main>
  );
}

