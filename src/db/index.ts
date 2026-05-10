import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { count } from "drizzle-orm";
import { getDataDir } from "@/src/data-dir";
import * as schema from "@/src/db/schema";

const DB_FILE = path.join(getDataDir(), "applications.db");
const MIGRATIONS_DIR = path.join(process.cwd(), "drizzle");

type Db = ReturnType<typeof drizzle<typeof schema>>;

declare global {
  var __appTrackerDb: Db | undefined;
  var __appTrackerDbBootstrapped: boolean | undefined;
}

function ensureDataDir() {
  fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
}

async function seedDefaultStages(db: Db) {
  const existing = await db.select({ c: count() }).from(schema.stageConfig);
  if ((existing[0]?.c ?? 0) > 0) return;

  await db.insert(schema.stageConfig).values([
    { name: "Wishlist", order: 10, isActive: true },
    { name: "Applied", order: 20, isActive: true },
    { name: "Screening", order: 30, isActive: true },
    { name: "Interview", order: 40, isActive: true },
    { name: "Offer", order: 50, isActive: true },
    { name: "Rejected", order: 60, isActive: true }
  ]);
}

export async function getDb() {
  if (!global.__appTrackerDb) {
    ensureDataDir();
    const sqlite = new Database(DB_FILE);
    sqlite.pragma("journal_mode = WAL");
    global.__appTrackerDb = drizzle(sqlite, { schema });
  }

  if (!global.__appTrackerDbBootstrapped) {
    // Apply migrations on boot to keep local-first UX simple.
    migrate(global.__appTrackerDb, { migrationsFolder: MIGRATIONS_DIR });
    await seedDefaultStages(global.__appTrackerDb);
    global.__appTrackerDbBootstrapped = true;
  }

  return global.__appTrackerDb;
}

