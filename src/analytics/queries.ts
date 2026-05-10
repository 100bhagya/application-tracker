import { sql } from "drizzle-orm";
import { getDb } from "@/src/db";
import { applications, stageConfig } from "@/src/db/schema";
import { asc, eq } from "drizzle-orm";

export async function getApplicationsPerWeek() {
  const db = await getDb();

  const weekKey = sql<string>`strftime('%Y-%W', datetime((coalesce(${applications.appliedDate}, ${applications.createdAt}) / 1000), 'unixepoch'))`;

  const rows = await db
    .select({
      week: weekKey,
      count: sql<number>`count(*)`.mapWith(Number)
    })
    .from(applications)
    .where(eq(applications.isArchived, false))
    .groupBy(weekKey)
    .orderBy(asc(weekKey));

  return rows.map((r) => ({
    week: r.week,
    count: r.count
  }));
}

export async function getStageCounts() {
  const db = await getDb();

  const rows = await db
    .select({
      stageId: stageConfig.id,
      stageName: stageConfig.name,
      stageOrder: stageConfig.order,
      count: sql<number>`count(${applications.id})`.mapWith(Number)
    })
    .from(stageConfig)
    .leftJoin(applications, eq(applications.stageId, stageConfig.id))
    .where(eq(stageConfig.isActive, true))
    .groupBy(stageConfig.id)
    .orderBy(asc(stageConfig.order));

  return rows.map((r) => ({
    stageId: r.stageId,
    stageName: r.stageName,
    stageOrder: r.stageOrder,
    count: r.count
  }));
}

