import path from "node:path";

/**
 * Root directory for SQLite DB and uploaded files.
 * Set DATA_DIR in production (e.g. /data when using a Fly.io volume).
 */
export function getDataDir(): string {
  const env = process.env.DATA_DIR;
  if (env) return path.resolve(env);
  return path.join(process.cwd(), "data");
}
