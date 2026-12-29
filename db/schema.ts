import { pgTable, text, timestamp, integer, boolean, uuid, index, uniqueIndex } from "drizzle-orm/pg-core";

export const ROLES = ["owner", "editor", "viewer"] as const;
export type Role = (typeof ROLES)[number];

export const CONTENT_STATUSES = ["idea", "scripted", "editing", "scheduled", "posted"] as const;
export type ContentStatus = (typeof CONTENT_STATUSES)[number];

export const CHAPTER_IDS = ["beginning", "weight", "reckoning"] as const;
export type ChapterId = (typeof CHAPTER_IDS)[number];

export const SUBSCRIBER_STATUSES = ["active", "unsubscribed"] as const;
export const PRODUCT_STATUSES = ["draft", "live"] as const;
export const LETTER_STATUSES = ["draft", "sending", "sent", "failed"] as const;
export type LetterStatus = (typeof LETTER_STATUSES)[number];

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull(),
    name: text("name").notNull(),
    role: text("role").$type<Role>().notNull().default("viewer"),
    passwordHash: text("password_hash").notNull(),
    active: boolean("active").notNull().default(true),
    mustChangePassword: boolean("must_change_password").notNull().default(false),
    lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("users_email_idx").on(t.email)]
);

export const sessions = pgTable(
  "sessions",
  {
    // sha256 of the cookie token; the raw token never touches the database
    id: text("id").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    userAgent: text("user_agent"),
  },
  (t) => [index("sessions_user_idx").on(t.userId)]
);

export const loginAttempts = pgTable(
  "login_attempts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    key: text("key").notNull(), // email or ip
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("login_attempts_key_idx").on(t.key, t.createdAt)]
);

export const subscribers = pgTable(
  "subscribers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull(),
    name: text("name"),
    source: text("source").notNull().default("website"),
    chapter: text("chapter").$type<ChapterId>(),
    status: text("status").$type<(typeof SUBSCRIBER_STATUSES)[number]>().notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("subscribers_email_idx").on(t.email), index("subscribers_created_idx").on(t.createdAt)]
);

export const contentItems = pgTable(
  "content_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    title: text("title").notNull(),
    chapter: text("chapter").$type<ChapterId>().notNull(),
    status: text("status").$type<ContentStatus>().notNull().default("idea"),
    publishOn: timestamp("publish_on", { withTimezone: true }),
    ownerId: uuid("owner_id").references(() => users.id, { onDelete: "set null" }),
    notes: text("notes"),
    instagramUrl: text("instagram_url"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("content_publish_idx").on(t.publishOn)]
);

export const products = pgTable("products", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  kind: text("kind").notNull().default("Gift pick"),
  description: text("description"),
  url: text("url"),
  chapter: text("chapter").$type<ChapterId>(),
  status: text("status").$type<(typeof PRODUCT_STATUSES)[number]>().notNull().default("draft"),
  clicks: integer("clicks").notNull().default(0),
  imageUrl: text("image_url"),
  price: text("price"), // shown as written, e.g. "$24.99"
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Answers to the shop page's question. Totals only: nothing about who answered. */
export const shopVotes = pgTable("shop_votes", {
  idea: text("idea").primaryKey(), // an id from SHOP_IDEAS in lib/content.ts
  votes: integer("votes").notNull().default(0),
});

export const activity = pgTable(
  "activity",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    action: text("action").notNull(),
    detail: text("detail"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("activity_created_idx").on(t.createdAt)]
);

/** The weekly letter: written in the dashboard, sent through Resend. */
export const letters = pgTable(
  "letters",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    subject: text("subject").notNull(),
    body: text("body").notNull(),
    status: text("status").$type<LetterStatus>().notNull().default("draft"),
    // Resume point: subscribers are sent in id order; this is the last id handed to Resend.
    cursor: uuid("cursor"),
    sentCount: integer("sent_count").notNull().default(0),
    lastError: text("last_error"),
    createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    // Set by an owner on a draft; the daily cron sends it once this time has passed. Editing clears it.
    scheduledFor: timestamp("scheduled_for", { withTimezone: true }),
  },
  (t) => [index("letters_created_idx").on(t.createdAt)]
);

export const TOKEN_SCOPES = ["read", "write"] as const;
export type TokenScope = (typeof TOKEN_SCOPES)[number];

/** Personal tokens that let Claude use /api/mcp as a team member. */
export const apiTokens = pgTable(
  "api_tokens",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    // sha256 of the token; the token itself is shown once and never stored
    tokenHash: text("token_hash").notNull(),
    scope: text("scope").$type<TokenScope>().notNull().default("read"),
    lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("api_tokens_hash_idx").on(t.tokenHash), index("api_tokens_user_idx").on(t.userId)]
);

/** One-hour, single-use password reset links. Only the sha256 of the link's token is stored. */
export const passwordResets = pgTable(
  "password_resets",
  {
    id: text("id").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (t) => [index("password_resets_user_idx").on(t.userId)]
);

export const CHANNEL_IDS = ["celebratemen", "glowtruth"] as const;
export type ChannelId = (typeof CHANNEL_IDS)[number];

/** YouTube videos shown on the homepage, pasted in from /admin/videos. */
export const videos = pgTable(
  "videos",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    youtubeId: text("youtube_id").notNull(),
    title: text("title").notNull(),
    channel: text("channel").$type<ChannelId>().notNull(),
    isShort: boolean("is_short").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("videos_youtube_idx").on(t.youtubeId), index("videos_created_idx").on(t.createdAt)]
);

export type User = typeof users.$inferSelect;
export type Video = typeof videos.$inferSelect;
export type Letter = typeof letters.$inferSelect;
export type ContentItem = typeof contentItems.$inferSelect;
export type Subscriber = typeof subscribers.$inferSelect;
export type Product = typeof products.$inferSelect;
