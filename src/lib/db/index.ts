import { createClient, type Client } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";

import * as schema from "./schema";

// TURSO_DATABASE_URL is a remote libsql:// URL in production (Vercel has no
// persistent disk). Falling back to a local file: URL keeps `pnpm dev` and
// `pnpm db:seed` working against a plain file on disk with no extra setup.
const remoteUrl = process.env.TURSO_DATABASE_URL;
const authToken = process.env.TURSO_AUTH_TOKEN;

function createLocalClient(): Client {
  const databasePath = resolve(
    /* turbopackIgnore: true */ process.cwd(),
    process.env.DATABASE_PATH ?? "./data/ltm-sports.db",
  );
  mkdirSync(dirname(databasePath), { recursive: true });
  return createClient({ url: `file:${databasePath}` });
}

const globalForDatabase = globalThis as unknown as {
  libsqlClient?: Client;
};

const client = globalForDatabase.libsqlClient ?? (remoteUrl ? createClient({ url: remoteUrl, authToken }) : createLocalClient());

// `next build` collects page data across several worker processes that each open this
// same local file at once; the very first WAL-mode switch can collide with SQLITE_BUSY
// before busy_timeout is in effect. Retrying a few times only matters for that local
// multi-process cold start — Turso's remote connection in production never hits this.
async function runPragmaWithRetry(sql: string, attempts = 5) {
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      await client.execute(sql);
      return;
    } catch (error) {
      const isBusy = error instanceof Error && error.message.includes("SQLITE_BUSY");
      if (!isBusy || attempt === attempts) throw error;
      await new Promise((resolveDelay) => setTimeout(resolveDelay, 50 * attempt));
    }
  }
}

if (!remoteUrl) {
  await runPragmaWithRetry("PRAGMA busy_timeout = 5000");
  await runPragmaWithRetry("PRAGMA journal_mode = WAL");
}
await runPragmaWithRetry("PRAGMA foreign_keys = ON");

if (process.env.NODE_ENV !== "production") {
  globalForDatabase.libsqlClient = client;
}

export const db = drizzle(client, { schema });
export { client };
