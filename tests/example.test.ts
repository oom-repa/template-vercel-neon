import assert from "node:assert/strict";
import { test } from "node:test";

// Testy jen na hlavní tok čisté logiky (node --test, bez dalších závislostí).
test("ukázka", () => {
  assert.equal(1 + 1, 2);
});
