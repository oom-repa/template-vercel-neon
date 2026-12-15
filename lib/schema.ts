import { bigint, boolean, date, integer, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";
import type { FeedbackKind, FeedbackRating } from "./feedback-format";

// Zrcadlí migrations/*.sql – tabulky se zakládají migracemi, ne Drizzlem.

export const notes = pgTable("notes", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull(),
  text: text("text").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// Volitelný vzor: denní počítadlo volání AI (lib/ai-limit.ts).
export const aiUsage = pgTable(
  "ai_usage",
  {
    userId: text("user_id").notNull(),
    day: date("day").notNull(),
    count: integer("count").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.userId, t.day] })],
);

// Zpětná vazba (lib/feedback.ts, migrations/003_feedback.sql).
export const feedback = pgTable("feedback", {
  id: uuid("id").primaryKey().defaultRandom(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  kind: text("kind").$type<FeedbackKind>().notNull(),
  question: text("question"),
  rating: text("rating").$type<FeedbackRating>(),
  message: text("message"),
  who: text("who"),
  od: text("od"),
  pageUrl: text("page_url"),
  appVersion: text("app_version"),
  account: text("account"),
  role: text("role"),
  userAgent: text("user_agent"),
  viewport: text("viewport"),
  lastError: text("last_error"),
  githubIssueUrl: text("github_issue_url"),
});

// Měření používání (lib/analytics.ts, migrations/004_app_events.sql).
export const appEvents = pgTable("app_events", {
  id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
  name: text("name").notNull(),
  userId: text("user_id"),
  demo: boolean("demo").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
