import assert from "node:assert/strict";
import { test } from "node:test";
// Better Auth (Neon Auth) ověřuje hesla tímto kódem; náš hash musí být kompatibilní oběma směry.
import * as betterAuth from "@better-auth/utils/password";
import { demoPassword, hashPassword, verifyPassword } from "../lib/demo-provision.ts";

test("hash demo hesla ověří Better Auth a naopak", async () => {
  const ours = await hashPassword("tajne-demo-heslo");
  assert.match(ours, /^[0-9a-f]{32}:[0-9a-f]{128}$/);
  assert.equal(await betterAuth.verifyPassword(ours, "tajne-demo-heslo"), true);
  assert.equal(await betterAuth.verifyPassword(ours, "jine"), false);

  const theirs = await betterAuth.hashPassword("tajne-demo-heslo");
  assert.equal(await verifyPassword(theirs, "tajne-demo-heslo"), true);
  assert.equal(await verifyPassword(theirs, "jine"), false);
});

test("neplatný hash se bere jako nesouhlasící heslo", async () => {
  assert.equal(await verifyPassword(null, "x"), false);
  assert.equal(await verifyPassword("bez-dvojtecky", "x"), false);
});

test("heslo demo účtů: DEMO_PASSWORD, jinak odvozené z DATABASE_URL (stabilní, aspoň 8 znaků)", () => {
  const saved = { db: process.env.DATABASE_URL, demo: process.env.DEMO_PASSWORD };
  try {
    delete process.env.DEMO_PASSWORD;
    process.env.DATABASE_URL = "postgresql://a";
    const derived = demoPassword();
    assert.equal(derived, demoPassword());
    assert.ok(derived.length >= 8);
    process.env.DATABASE_URL = "postgresql://b";
    assert.notEqual(demoPassword(), derived);
    process.env.DEMO_PASSWORD = "z-env";
    assert.equal(demoPassword(), "z-env");
  } finally {
    if (saved.db === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = saved.db;
    if (saved.demo === undefined) delete process.env.DEMO_PASSWORD;
    else process.env.DEMO_PASSWORD = saved.demo;
  }
});
