import assert from "node:assert/strict";
import { test } from "node:test";
import {
  DEMO_ACCOUNTS,
  DEMO_EMAIL_DOMAIN,
  demoAccountByEmail,
  findDemoAccount,
  isDemoEmail,
  resolveDemoLogin,
} from "../lib/demo-accounts.ts";

const [user, admin] = DEMO_ACCOUNTS;

test("jeden účet na roli, personalizované jméno malými písmeny bez diakritiky", () => {
  for (const a of DEMO_ACCOUNTS) {
    assert.match(a.login, /^[a-z]+(\.[a-z]+)?$/);
    assert.equal(a.email, `${a.login}@${DEMO_EMAIL_DOMAIN}`);
  }
  assert.equal(new Set(DEMO_ACCOUNTS.map((a) => a.login)).size, DEMO_ACCOUNTS.length);
  assert.equal(user.admin, false);
  assert.equal(admin.admin, true);
});

test("demo jméno (i alias demo) + heslo demo se přeloží na technický e-mail a skutečné heslo", () => {
  assert.deepEqual(resolveDemoLogin(` ${user.login.toUpperCase()} `, "demo", "tajne"), {
    email: user.email,
    password: "tajne",
    demo: user,
  });
  assert.equal(findDemoAccount("demo"), user);
  assert.equal(resolveDemoLogin(admin.login, "demo", "tajne").email, admin.email);
});

test("ostatní přihlášení projdou beze změny", () => {
  assert.deepEqual(resolveDemoLogin("jan@firma.cz", "heslo123", "x"), { email: "jan@firma.cz", password: "heslo123", demo: undefined });
  assert.equal(resolveDemoLogin(user.login, "spatne", "x").demo, undefined);
  assert.equal(resolveDemoLogin("demo9", "demo", "x").demo, undefined);
});

test("role a e-maily demo účtů", () => {
  assert.equal(demoAccountByEmail(admin.email.toUpperCase()), admin);
  assert.equal(demoAccountByEmail("jan@firma.cz"), undefined);
  assert.equal(isDemoEmail(user.email), true);
  assert.equal(isDemoEmail("jan@firma.cz"), false);
});
