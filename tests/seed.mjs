// Fills a throwaway database with test people, tokens and letters: a new PGlite folder, or an empty local Postgres. Never point it at .data/.
import path from "node:path";
import { createHash, randomBytes, randomUUID, scryptSync } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";

export const PASSWORD = "local-test-password";
const sha = (s) => createHash("sha256").update(s).digest("hex");

function hash(pw) {
  const salt = randomBytes(16);
  const key = scryptSync(pw, salt, 64, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
  return `scrypt$16384$8$1$${salt.toString("base64")}$${key.toString("base64")}`;
}

const migrationsFolder = path.join(import.meta.dirname, "..", "drizzle");

async function open(target) {
  if (!/^postgres(ql)?:/.test(target)) {
    const pg = new PGlite(target);
    await migrate(drizzle(pg), { migrationsFolder });
    return pg;
  }
  if (!["localhost", "127.0.0.1"].includes(new URL(target).hostname)) throw new Error("Tests only run on a Postgres on this computer.");
  const { default: postgres } = await import("postgres");
  const pgDrizzle = await import("drizzle-orm/postgres-js");
  const pgMigrate = await import("drizzle-orm/postgres-js/migrator");
  const client = postgres(target, { max: 1 });
  const [{ n }] = await client`select count(*)::int n from information_schema.tables where table_schema = 'public'`;
  if (n) { await client.end(); throw new Error("The test database isn't empty. Create a new one."); }
  await client.end();
  const m = postgres(target, { max: 1 }); // drizzle changes a client's date handling, so migrate on a separate one
  await pgMigrate.migrate(pgDrizzle.drizzle(m), { migrationsFolder });
  await m.end();
  const c = postgres(target, { max: 1 });
  return { query: (q, v = []) => c.unsafe(q, v), close: () => c.end() };
}

export async function seed(target) {
  const pg = await open(target);
  const out = { users: {}, tokens: {}, letters: {}, sessions: {} };

  const user = async (key, role, active = true) => {
    const id = (out.users[key] = randomUUID());
    await pg.query("insert into users (id,email,name,role,password_hash,active) values ($1,$2,$3,$4,$5,$6)", [id, `${key}@example.test`, `Test ${key}`, role, hash(PASSWORD), active]);
  };
  const token = async (key, who, scope, days = 30) => {
    const t = (out.tokens[key] = `cm_${randomBytes(32).toString("base64url")}`);
    await pg.query("insert into api_tokens (user_id,name,token_hash,scope,expires_at) values ($1,$2,$3,$4,$5)", [out.users[who], key, sha(t), scope, new Date(Date.now() + days * 864e5)]);
  };
  const letter = async (key, scheduledFor) => {
    const id = (out.letters[key] = randomUUID());
    await pg.query("insert into letters (id,subject,body,scheduled_for) values ($1,$2,$3,$4)", [id, `Letter ${key}`, "A few honest sentences for testing.", scheduledFor]);
  };

  await user("owner", "owner");
  await user("editor", "editor");
  await user("viewer", "viewer");
  await user("gone", "owner", false);
  await token("owner", "owner", "write");
  await token("editor", "editor", "write");
  await token("editorRead", "editor", "read");
  await token("viewer", "viewer", "write");
  await token("gone", "gone", "write");
  await token("expired", "owner", "write", -1);

  const s = (out.sessions.owner = randomBytes(32).toString("base64url"));
  await pg.query("insert into sessions (id,user_id,expires_at) values ($1,$2,$3)", [sha(s), out.users.owner, new Date(Date.now() + 864e5)]);

  await letter("due", new Date(Date.now() - 60e3));
  await letter("later", new Date(Date.now() + 5 * 864e5));
  await letter("plain", null);
  await pg.query("insert into subscribers (email,status) values ('reader1@example.test','active'),('reader2@example.test','active'),('left@example.test','unsubscribed')");
  await pg.close();
  return out;
}

if (process.argv[1] === import.meta.filename) {
  if (!process.argv[2]) throw new Error("Usage: node tests/seed.mjs <new folder>");
  await seed(process.argv[2]);
  console.log(`Seeded. Sign in as owner@example.test with the PASSWORD in tests/seed.mjs.`);
}
