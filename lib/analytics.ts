import { track } from "@vercel/analytics/server";
import type { AppEvent } from "./analytics-events";
import { db } from "./db";
import { isDemoEmail } from "./demo-accounts";
import { appEvents } from "./schema";

/**
 * Zaznamená událost měření (společná část šablony, do appek se kopíruje beze změn).
 * 1) Řádek v tabulce `app_events` – funguje všude a zdarma, přehled po týdnech na /admin/statistiky.
 * 2) Vlastní událost ve Vercel Web Analytics (`track`) – v dashboardu Vercelu vedle návštěv;
 *    Vercel ji započítá jen na plánu Pro/Enterprise, na Hobby se tiše zahodí.
 * Měření nikdy nesmí shodit akci uživatele, proto chyby jen loguje.
 * `request` předejte z route handleru; v server actions si ho knihovna najde sama.
 */
export async function trackEvent(
  name: AppEvent,
  user: { id: string; email: string } | null,
  options: { typ?: string; request?: Request } = {},
) {
  const demo = user ? isDemoEmail(user.email) : false;
  await Promise.all([
    db()
      .insert(appEvents)
      .values({ name, userId: user?.id ?? null, demo })
      .catch((error) => console.error(`měření ${name}: zápis do DB selhal`, error)),
    track(name, { demo, ...(options.typ ? { typ: options.typ } : {}) }, options.request ? { request: options.request } : undefined).catch(
      (error) => console.error(`měření ${name}: Vercel Analytics selhal`, error),
    ),
  ]);
}
