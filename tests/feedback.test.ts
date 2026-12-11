import assert from "node:assert/strict";
import { test } from "node:test";
import { clean, issueBody, issueTitle, odFromParams } from "../lib/feedback-format.ts";

test("osobní odkaz ?od=: ořízne, prázdné je null", () => {
  assert.equal(odFromParams(new URLSearchParams("od=%20Jana%20")), "Jana");
  assert.equal(odFromParams(new URLSearchParams("od=")), null);
  assert.equal(odFromParams(new URLSearchParams("x=1")), null);
});

test("clean: prázdné → null, dlouhé se ořízne", () => {
  assert.equal(clean("  "), null);
  assert.equal(clean(42), null);
  assert.equal(clean("abcdef", 3), "abc");
});

test("issue: chyba nese stránku a roli, prázdné řádky vynechá", () => {
  const f = { kind: "chyba" as const, message: "Nejde uložit", pageUrl: "https://x/a", role: "admin", od: "jana" };
  assert.equal(issueTitle("appka", f), "[appka] Chyba: Nejde uložit");
  const body = issueBody(f);
  assert.match(body, /\| Stránka \| https:\/\/x\/a \|/);
  assert.match(body, /\| Odkaz \?od= \| jana \|/);
  assert.doesNotMatch(body, /Účet/);
});

test("issue: odpověď na otázku má v titulku otázku a palec", () => {
  const f = { kind: "otazka" as const, question: "Šlo to snadno?", rating: "dolu" as const, message: null };
  assert.equal(issueTitle("appka", f), "[appka] Šlo to snadno? 👎");
});
