// Runs database migrations against DATABASE_URL before a production build.
// Locally (no DATABASE_URL) the app migrates its built-in database on start, so this does nothing.
import path from "node:path";

const url = process.env.DATABASE_URL;
if (!url) {
  console.log("[migrate] DATABASE_URL not set, skipping (local database migrates on start).");
  process.exit(0);
}

const { default: postgres } = await import("postgres");
const { drizzle } = await import("drizzle-orm/postgres-js");
const { migrate } = await import("drizzle-orm/postgres-js/migrator");

const client = postgres(url, { max: 1, onnotice: () => {} });
try {
  await migrate(drizzle(client), { migrationsFolder: path.join(process.cwd(), "drizzle") });
  console.log("[migrate] Database is up to date.");
} finally {
  await client.end();
}
