import { defineConfig } from "drizzle-kit";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";

const remoteUrl = process.env.TURSO_DATABASE_URL;

export default remoteUrl
  ? defineConfig({
      dialect: "turso",
      schema: "./src/lib/db/schema.ts",
      out: "./drizzle",
      dbCredentials: {
        url: remoteUrl,
        authToken: process.env.TURSO_AUTH_TOKEN,
      },
    })
  : (() => {
      const databasePath = process.env.DATABASE_PATH ?? "./data/ltm-sports.db";
      mkdirSync(dirname(databasePath), { recursive: true });
      return defineConfig({
        dialect: "sqlite",
        schema: "./src/lib/db/schema.ts",
        out: "./drizzle",
        dbCredentials: {
          url: databasePath,
        },
      });
    })();
