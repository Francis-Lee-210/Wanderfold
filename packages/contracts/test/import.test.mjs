import assert from "node:assert/strict";
import test from "node:test";

test("compiled contracts package can be imported", async () => {
  await assert.doesNotReject(() => import("../dist/index.js"));
});
