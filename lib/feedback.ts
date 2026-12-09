"use server";

import { eq } from "drizzle-orm";
import { cookies, headers } from "next/headers";
import { currentUser, isAdmin } from "./auth";
import { db } from "./db";
import { clean, FEEDBACK_KINDS, OD_COOKIE, issueBody, issueTitle, type FeedbackInput, type FeedbackRecord } from "./feedback-format";
import { feedback } from "./schema";

// Společná část šablony – do appek se kopíruje beze změn.
// Zpětná vazba jde do tabulky `feedback` v DB appky a s tokenem i jako issue do soukromého repa
// (`FEEDBACK_GITHUB_REPO`, výchozí oom-repa/zpetna-vazba) se štítkem = název repa appky.
// Repo appky bývá veřejné, zpětná vazba od lidí do něj nepatří.

/**
 * Server action volaná z components/feedback.tsx (funguje i pro nepřihlášené).
 * Kontext ze serveru (účet, role, verze, prohlížeč, ?od=) doplní sama.
 */
export async function submitFeedback(input: FeedbackInput) {
  if (!(input.kind in FEEDBACK_KINDS)) throw new Error("Neznámý typ zpětné vazby");
  const rating = input.rating === "nahoru" || input.rating === "dolu" ? input.rating : null;
  const message = clean(input.message);
  if (!message && !rating) throw new Error("Prázdná zpětná vazba");

  const user = await currentUser().catch(() => null);
  const record: FeedbackRecord = {
    kind: input.kind,
    question: input.kind === "otazka" ? clean(input.question, 300) : null,
    rating,
    message,
    who: clean(input.who, 120),
    pageUrl: clean(input.pageUrl, 500),
    viewport: clean(input.viewport, 40),
    lastError: clean(input.lastError, 1000),
    od: (await cookies()).get(OD_COOKIE)?.value || null,
    appVersion: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) || "dev",
    account: user?.email ?? null,
    role: !user ? "nepřihlášený" : isAdmin(user) ? "admin" : "přihlášený",
    userAgent: clean((await headers()).get("user-agent"), 300),
  };

  const [row] = await db().insert(feedback).values(record).returning({ id: feedback.id });

  // GitHub je bonus: když chybí token nebo volání selže, záznam zůstane v DB.
  try {
    const url = await createIssue(record);
    if (url) await db().update(feedback).set({ githubIssueUrl: url }).where(eq(feedback.id, row.id));
  } catch (error) {
    console.error("Zpětná vazba: issue se nepodařilo založit", error);
  }
}

/** Štítek issue = název repa appky (Vercel ho dává do env), lokálně `FEEDBACK_APP`. */
function appName() {
  return process.env.VERCEL_GIT_REPO_SLUG || process.env.FEEDBACK_APP || "lokalni-vyvoj";
}

async function createIssue(record: FeedbackRecord): Promise<string | null> {
  const token = process.env.FEEDBACK_GITHUB_TOKEN;
  if (!token) return null;
  const repo = process.env.FEEDBACK_GITHUB_REPO || "oom-repa/zpetna-vazba";
  const app = appName();

  const post = (labels: string[]) =>
    fetch(`https://api.github.com/repos/${repo}/issues`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": app,
      },
      body: JSON.stringify({ title: issueTitle(app, record), body: issueBody(record), labels }),
    });

  let res = await post([app]);
  if (res.status === 422) res = await post([]); // štítek nejde přiřadit → aspoň issue bez něj
  if (!res.ok) throw new Error(`GitHub ${res.status}: ${await res.text()}`);
  return ((await res.json()) as { html_url: string }).html_url;
}
