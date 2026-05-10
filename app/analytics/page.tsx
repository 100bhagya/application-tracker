import Link from "next/link";
import { AnalyticsCharts } from "@/components/analytics-charts";
import { getApplicationsPerWeek, getStageCounts } from "@/src/analytics/queries";

export default async function AnalyticsPage() {
  const [perWeek, stageCounts] = await Promise.all([
    getApplicationsPerWeek(),
    getStageCounts()
  ]);

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold">Analytics</h1>
          <p className="mt-2 text-sm text-neutral-600">
            Quick view into application volume and pipeline health.
          </p>
        </div>
        <Link
          href="/applications"
          className="rounded-md border border-neutral-200 px-3 py-2 text-sm font-medium hover:bg-neutral-50"
        >
          Back to applications
        </Link>
      </div>

      <div className="mt-6">
        <AnalyticsCharts
          perWeek={perWeek}
          stageCounts={stageCounts.map((s) => ({
            stageName: s.stageName,
            count: s.count
          }))}
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-lg border border-neutral-200 p-4">
          <h2 className="text-sm font-semibold">Per week (table)</h2>
          <table className="mt-3 w-full text-sm">
            <thead className="text-left text-xs text-neutral-600">
              <tr>
                <th className="py-2">Week</th>
                <th className="py-2 text-right">Count</th>
              </tr>
            </thead>
            <tbody>
              {perWeek.map((r) => (
                <tr key={r.week} className="border-t border-neutral-200">
                  <td className="py-2">{r.week}</td>
                  <td className="py-2 text-right">{r.count}</td>
                </tr>
              ))}
              {perWeek.length === 0 ? (
                <tr>
                  <td className="py-8 text-neutral-600" colSpan={2}>
                    No data yet.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>

        <div className="rounded-lg border border-neutral-200 p-4">
          <h2 className="text-sm font-semibold">Stages (table)</h2>
          <table className="mt-3 w-full text-sm">
            <thead className="text-left text-xs text-neutral-600">
              <tr>
                <th className="py-2">Stage</th>
                <th className="py-2 text-right">Count</th>
              </tr>
            </thead>
            <tbody>
              {stageCounts.map((r) => (
                <tr key={r.stageId} className="border-t border-neutral-200">
                  <td className="py-2">{r.stageName}</td>
                  <td className="py-2 text-right">{r.count}</td>
                </tr>
              ))}
              {stageCounts.length === 0 ? (
                <tr>
                  <td className="py-8 text-neutral-600" colSpan={2}>
                    No data yet.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}

