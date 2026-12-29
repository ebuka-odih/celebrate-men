// End-to-end checks against the production build (run `npm test`, which builds first), a throwaway database and a fake Resend.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { PASSWORD, seed } from "./seed.mjs";

const PORT = 3299;
const BASE = `http://localhost:${PORT}`;
const CRON = "test-cron-secret";
const PG = process.env.TEST_DATABASE_URL || ""; // optional: an empty local Postgres, the same driver as production
const dir = mkdtempSync(path.join(tmpdir(), "cm-test-"));
const mail = [];
let data, web, resend, log = "";

before(async () => {
  data = await seed(PG || path.join(dir, "db"));
  resend = createServer((req, res) => {
    let b = "";
    req.on("data", (c) => (b += c)).on("end", () => {
      mail.push({ path: req.url, key: req.headers["idempotency-key"], body: JSON.parse(b) });
      res.setHeader("content-type", "application/json").end("{}");
    });
  });
  await new Promise((r) => resend.listen(0, "127.0.0.1", r));
  web = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)], {
    cwd: path.join(import.meta.dirname, ".."),
    env: {
      ...process.env, DATABASE_URL: PG, PGLITE_DIR: path.join(dir, "db"), CRON_SECRET: CRON, EMAIL_SECRET: "test-email-secret",
      RESEND_API_KEY: "re_test", RESEND_API_URL: `http://127.0.0.1:${resend.address().port}`, LETTER_FROM: "Test <t@example.test>",
      NEXT_PUBLIC_SITE_URL: BASE,
    },
  });
  web.stdout.on("data", (d) => (log += d));
  web.stderr.on("data", (d) => (log += d));
  for (let i = 0; ; i++) {
    if (web.exitCode !== null || i > 120) throw new Error(`Server didn't start:\n${log}`);
    if (await fetch(`${BASE}/robots.txt`).then((r) => r.ok, () => false)) break;
    await new Promise((r) => setTimeout(r, 250));
  }
});

after(async () => {
  if (web && web.exitCode === null) {
    const closed = new Promise((r) => web.once("exit", r));
    web.kill("SIGTERM");
    await closed;
  }
  resend?.close();
  rmSync(dir, { recursive: true, force: true });
});

const post = (token) =>
  fetch(`${BASE}/api/mcp`, {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json, text/event-stream", ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
  });

async function connect(token) {
  const c = new Client({ name: "test", version: "1" });
  await c.connect(new StreamableHTTPClientTransport(new URL(`${BASE}/api/mcp`), { requestInit: { headers: { authorization: `Bearer ${token}` } } }));
  const call = async (name, args = {}) => {
    const r = await c.callTool({ name, arguments: args });
    const text = r.content[0].text;
    return r.isError ? { error: text } : JSON.parse(text);
  };
  return { names: async () => (await c.listTools()).tools.map((t) => t.name).sort(), call, close: () => c.close() };
}

/** Submits the first form on a page that contains `marker`, the way a browser without JavaScript would. */
async function submit(page, marker, fields, cookie) {
  const headers = cookie ? { cookie } : {};
  const html = await (await fetch(BASE + page, { headers })).text();
  const form = html.match(/<form[\s\S]*?<\/form>/g)?.find((f) => f.includes(marker));
  assert.ok(form, `no form with ${marker} on ${page}`);
  const fd = new FormData();
  const un = (s) => s.replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
  for (const [tag] of form.matchAll(/<input[^>]*type="hidden"[^>]*>/g)) {
    fd.set(un(tag.match(/name="([^"]*)"/)[1]), un(tag.match(/value="([^"]*)"/)?.[1] ?? ""));
  }
  for (const [k, v] of Object.entries(fields)) fd.set(k, v);
  return fetch(BASE + page, { method: "POST", body: fd, headers: { ...headers, origin: BASE }, redirect: "manual" });
}

const until = async (fn) => {
  for (let i = 0; i < 50; i++) { const v = fn(); if (v) return v; await new Promise((r) => setTimeout(r, 100)); }
  assert.fail("timed out waiting");
};

test("The footer links to the brand's social accounts and hides empty ones", async () => {
  const html = await (await fetch(BASE)).text();
  const follow = html.slice(html.indexOf("Follow</h4>")).split("</ul>")[0];
  const links = [...follow.matchAll(/href="(https[^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(links, [
    "https://www.instagram.com/celebrate.men/", "https://www.tiktok.com/@celebratemen",
    "https://www.youtube.com/@CelebrateMen", "https://www.facebook.com/CelebrateMenn/",
  ]);
});

test("The homepage phone shows no made-up like or comment counts", async () => {
  const html = await (await fetch(BASE)).text();
  const ui = html.match(/<div class="ui"[^>]*>([\s\S]*?)<\/div>/)?.[1];
  assert.ok(ui, "phone buttons not found");
  assert.deepEqual([...ui.matchAll(/<\/i>([^<]*)<\/span>/g)].map((m) => m[1]), ["Like", "Save", "Send"]);
});

test("Shop is in the menu on the homepage and the shop page", async () => {
  for (const p of ["/", "/shop"]) {
    const html = await (await fetch(BASE + p)).text();
    const menu = html.match(/<nav class="links"[\s\S]*?<\/nav>/)?.[0] ?? "";
    assert.match(menu, /<a href="\/shop">Shop<\/a>/, p);
    assert.match(menu, /href="\/#reels"/, p); // section links must also work from the shop page
  }
});

test("Every dashboard page loads for an owner", async () => {
  const headers = { cookie: `cm_session=${data.sessions.owner}` };
  for (const p of ["", "/content", "/subscribers", "/subscribers?q=reader&status=active", "/videos", "/letter", "/store", "/team", "/account"]) {
    const r = await fetch(`${BASE}/admin${p}`, { headers, redirect: "manual" });
    assert.equal(r.status, 200, `/admin${p}`);
    assert.match(await r.text(), /Test owner/, `/admin${p}`);
  }
  const csv = await fetch(`${BASE}/api/admin/subscribers/export`, { headers });
  assert.equal(csv.status, 200);
  assert.match(await csv.text(), /reader1@example\.test/);
});

test("MCP refuses missing, wrong, expired and switched-off tokens", async () => {
  for (const t of [null, "nope", `cm_${"a".repeat(43)}`, data.tokens.expired, data.tokens.gone]) assert.equal((await post(t)).status, 401);
  assert.equal((await post(data.tokens.owner)).status, 200);
  assert.equal((await fetch(`${BASE}/api/mcp`)).status, 405);
});

test("MCP tools follow role and token access", async () => {
  const names = {};
  for (const k of ["owner", "editor", "editorRead", "viewer"]) {
    const c = await connect(data.tokens[k]);
    names[k] = await c.names();
    await c.close();
  }
  assert.deepEqual(names.viewer, ["get_overview", "list_products", "list_reels", "list_team", "list_videos"]);
  assert.ok(names.editorRead.includes("list_subscribers") && !names.editorRead.some((n) => /^(create|add|update|set|delete|remove|draft|send|unsubscribe)_/.test(n)));
  assert.ok(names.editor.includes("draft_letter") && !names.editor.includes("unsubscribe_subscriber"));
  assert.ok(names.owner.includes("unsubscribe_subscriber"));
  // Nothing reaches the whole list, the team or passwords.
  assert.ok(!names.owner.some((n) => /schedule|send_letter|member|role|password|token|export/.test(n)), names.owner.join());

  const v = await connect(data.tokens.viewer);
  const r = await v.call("create_reel", { title: "Not allowed", chapter: "weight" });
  assert.match(r.error, /not found/i);
  await v.close();
});

test("MCP changes Reels, videos and the store, and the website shows it", async () => {
  const c = await connect(data.tokens.editor);
  const reel = await c.call("create_reel", { title: "Call him today", chapter: "reckoning", publishOn: "2027-01-08", notes: "Hook first" });
  const moved = await c.call("update_reel", { id: reel.id, status: "scripted" });
  assert.deepEqual([moved.status, moved.publishOn, moved.notes, moved.title], ["scripted", "2027-01-08", "Hook first", "Call him today"]);
  assert.match((await c.call("update_reel", { id: reel.id, stauts: "posted" })).error, /unrecognized|invalid/i);
  assert.match((await c.call("update_reel", { id: reel.id, ownerId: "11111111-1111-4111-8111-111111111111" })).error, /on the team/);
  assert.equal((await c.call("list_reels", { status: "scripted" })).total, 1);
  assert.equal((await c.call("delete_reel", { id: reel.id })).deleted, "Call him today");
  assert.match((await c.call("delete_reel", { id: reel.id })).error, /no longer exists/);

  await c.call("add_video", { url: "https://youtu.be/dQw4w9WgXcQ", title: "Test video title", channel: "glowtruth" });
  assert.match((await c.call("add_video", { url: "https://youtu.be/dQw4w9WgXcQ", title: "Again", channel: "glowtruth" })).error, /already/);

  assert.match((await c.call("add_product", { name: "Bad link", url: "javascript:alert(1)" })).error, /https/);
  const p = await c.call("add_product", { name: "Test leather journal", url: "https://www.amazon.com/dp/B000000000", price: "$24.99" });
  assert.equal(p.status, "draft");
  assert.ok(!(await (await fetch(`${BASE}/shop`)).text()).includes("Test leather journal"));
  const photo = "https://images.example.test/journal.jpg";
  await c.call("update_product", { id: p.id, imageUrl: photo });
  assert.equal((await c.call("set_product_status", { id: p.id, status: "live" })).status, "live");
  assert.equal((await c.call("update_product", { id: p.id, price: "$19.99" })).url, "https://www.amazon.com/dp/B000000000");
  const shop = await (await fetch(`${BASE}/shop`)).text();
  assert.ok(shop.includes("Test leather journal") && shop.includes("$19.99"));
  assert.ok(shop.includes(`<img src="${photo}"`), "the photo is on the shop card");
  assert.ok(shop.includes(`/go/${p.id}`) && shop.includes("Buy on Amazon"));
  const buy = await fetch(`${BASE}/go/${p.id}`, { redirect: "manual" });
  assert.deepEqual([buy.status, buy.headers.get("location")], [302, "https://www.amazon.com/dp/B000000000"]);
  const home = await (await fetch(BASE)).text();
  assert.ok(home.includes("Test video title"));
  for (const html of [shop, home]) assert.ok(html.includes("As an Amazon Associate I earn from qualifying purchases."));

  const o = await c.call("get_overview");
  assert.ok(o.recentActivity.some((a) => a.action === "Published a store item (via Claude)"));
  await c.close();
});

test("Letters: drafting is allowed, tests go only to the token's owner, editing clears a schedule", async () => {
  const c = await connect(data.tokens.editor);
  const d = await c.call("draft_letter", { subject: "From Claude", body: "One honest letter, written for a test." });
  assert.deepEqual(await c.call("send_test_letter", { id: d.id }), { sentTo: "editor@example.test" });
  assert.deepEqual(mail.at(-1).body.to, ["editor@example.test"]);
  assert.ok((await c.call("get_letter", { id: data.letters.later })).scheduledFor);
  assert.equal((await c.call("update_letter", { id: data.letters.later, subject: "Changed subject" })).scheduleCleared, true);
  assert.equal((await c.call("get_letter", { id: data.letters.later })).scheduledFor, null);
  await c.close();
});

test("Cron needs its secret and sends a due letter exactly once", async () => {
  assert.equal((await fetch(`${BASE}/api/cron`)).status, 401);
  assert.equal((await fetch(`${BASE}/api/cron`, { headers: { authorization: "Bearer wrong" } })).status, 401);
  const run = () => fetch(`${BASE}/api/cron`, { headers: { authorization: `Bearer ${CRON}` } }).then((r) => r.json());
  const results = await Promise.all([run(), run()]);
  results.push(await run());
  assert.equal(results.reduce((n, r) => n + r.letters.sent, 0), 1);
  const batches = mail.filter((m) => m.path === "/emails/batch");
  assert.equal(batches.length, 1);
  assert.deepEqual(batches[0].body.map((e) => e.to[0]).sort(), ["reader1@example.test", "reader2@example.test"]);
});

test("An owner can schedule a letter from the dashboard; past days are refused", async () => {
  const cookie = `cm_session=${data.sessions.owner}`;
  const day = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
  const id = { id: data.letters.plain };
  assert.match(await (await submit("/admin/letter", 'name="day"', { ...id, day: day(-1) }, cookie)).text(), /Choose a later day/);
  await submit("/admin/letter", 'name="day"', { ...id, day: day(3) }, cookie);
  const c = await connect(data.tokens.owner);
  assert.equal((await c.call("get_letter", id)).scheduledFor, `${day(3)}T08:00:00.000Z`);
  await c.close();
});

test("Password reset: same reply for strangers, link works once, old access ends", async () => {
  const count = mail.length;
  const same = /If that email is on the team/;
  assert.match(await (await submit("/forgot", 'name="email"', { email: "stranger@example.test" })).text(), same);
  assert.match(await (await submit("/forgot", 'name="email"', { email: "owner@example.test" })).text(), same);
  const sent = await until(() => mail[count]);
  assert.deepEqual(sent.body.to, ["owner@example.test"]);
  const link = new URL(sent.body.text.match(/http\S+/)[0]);
  const page = link.pathname + link.search;
  const pw = { next: "a-brand-new-password", confirm: "a-brand-new-password" };

  assert.match(await (await submit(page, 'name="next"', { next: "short", confirm: "short" })).text(), /at least 10/i);
  const ok = await submit(page, 'name="next"', pw);
  assert.equal(ok.status, 303);
  assert.match(ok.headers.get("location"), /\/login\?reset=1/);
  assert.match(await (await submit(page, 'name="next"', pw)).text(), /expired or was already used/);

  assert.equal((await post(data.tokens.owner)).status, 401, "Claude token revoked");
  assert.equal((await fetch(`${BASE}/admin`, { headers: { cookie: `cm_session=${data.sessions.owner}` }, redirect: "manual" })).status, 307, "signed out");
  const login = await submit("/login", 'name="password"', { email: "owner@example.test", password: pw.next });
  assert.match(login.headers.get("location"), /\/admin/);
  assert.equal(mail.length, count + 1);
});

test("Letter sign-ups are saved with where they came from", async () => {
  await submit("/", 'name="email"', { email: "frompopup@example.test", source: "popup" });
  await submit("/", 'name="email"', { email: "frompage@example.test" });
  await submit("/", 'name="email"', { email: "forged@example.test", source: "<b>anything" });
  const c = await connect(data.tokens.editor);
  const text = JSON.stringify(await c.call("list_subscribers", {}));
  for (const [who, source] of [["frompopup", "popup"], ["frompage", "website"], ["forged", "website"]]) {
    assert.match(text, new RegExp(`{[^{}]*${who}@example\\.test[^{}]*"source":"${source}"`), who);
  }
  await c.close();
});

test("The contact email is in the footer and on the privacy page", async () => {
  for (const p of ["/", "/shop", "/privacy"]) {
    assert.match(await (await fetch(BASE + p)).text(), /href="mailto:hello@celebratemen\.co\.uk"/, p);
  }
});

test("The homepage and shop carry the \"Tell him\" message", async () => {
  const home = await (await fetch(BASE)).text();
  assert.match(home, /<h1>He did more than anyone said\. Tell him\.<\/h1>/);
  assert.match(home, /<meta property="og:description" content="He did more than anyone said\. Tell him\."/);
  assert.match(home, /A gift is one way to tell him/);
  assert.match(home, /Send this to <!-- -->your dad/);
  for (const old of [/coming to save you/, /Your habits are/i, /not the same as weak/, /Where are you on the tape/]) assert.doesNotMatch(home, old);
  assert.match(await (await fetch(`${BASE}/shop`)).text(), /<h2>He did more than anyone said\. Tell him\.<\/h2>/);
});

test("The homepage shows the week's three slots, not a day and voice per age group", async () => {
  const home = await (await fetch(BASE)).text();
  const week = home.match(/<nav class="week"[\s\S]*?<\/nav>/)?.[0] ?? "";
  assert.deepEqual([...week.matchAll(/class="day">(\w+)<\/span><b>([^<]+)</g)].map((m) => [m[1], m[2]]), [["Mon", "Tell him"], ["Wed", "Good men"], ["Fri", "For him"]]);
  assert.doesNotMatch(home, /in the voice of/);
});

test("The shop question counts real answers and the dashboard shows the totals", async () => {
  // Its own session: the password reset test above signs the seeded owner out.
  const login = await submit("/login", 'name="password"', { email: "editor@example.test", password: PASSWORD });
  const cookie = login.headers.get("set-cookie").split(";")[0];
  const total = async (name) =>
    (await (await fetch(`${BASE}/admin/store`, { headers: { cookie } })).text()).match(new RegExp(`<td>${name}</td><td class="num">(\\d+)</td>`))?.[1];
  assert.equal(await total("A book about him"), "0");
  for (const idea of ["book", "book", "drawing"]) {
    assert.match(await (await submit("/shop", 'name="idea"', { idea })).text(), /That helps us choose/);
  }
  assert.match(await (await submit("/shop", 'name="idea"', { idea: "made-up" })).text(), /Choose one of the options/);
  const c = await connect(data.tokens.editor);
  await c.call("add_product", { name: "Gift with no picture" });
  await c.close();
  const store = await (await fetch(`${BASE}/admin/store`, { headers: { cookie } })).text();
  assert.match(store, /Gift with no picture<\/b><small>[^<]*No photo/);
  const withPhoto = store.match(/Test leather journal<\/a><\/b><small>([^<]*)/)?.[1];
  assert.ok(withPhoto && !withPhoto.includes("No photo"), `items with a photo are not marked: ${withPhoto}`);
  assert.deepEqual([await total("A book about him"), await total("A drawing of him"), await total("A shirt")], ["2", "1", "0"]);
});
