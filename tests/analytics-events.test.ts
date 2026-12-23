import assert from "node:assert/strict";
import { test } from "node:test";
import { byWeek } from "../lib/analytics-events.ts";

test("přehled po týdnech, nejnovější první", () => {
  const weeks = byWeek([
    { week: "2026-12-07", name: "demo", count: 3, users: 2 },
    { week: "2026-12-14", name: "hlavni-akce", count: 5, users: 1 },
    { week: "2026-12-14", name: "demo", count: 1, users: 1 },
  ]);
  assert.deepEqual(
    weeks.map((w) => w.week),
    ["2026-12-14", "2026-12-07"],
  );
  assert.deepEqual(weeks[0].events["hlavni-akce"], { count: 5, users: 1 });
  assert.equal(weeks[1].events["hlavni-akce"], undefined);
});
