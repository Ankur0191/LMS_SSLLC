import test from "node:test";
import assert from "node:assert/strict";
import { loginAccount } from "../lib/first-login.mjs";
import { matches, token } from "../lib/store.mjs";
const email = "first@example.org",
  password = token();
const env = { ADMIN_EMAIL: email, ADMIN_PASSWORD: password };
function fixture(record) {
  return {
    async findOne(query) {
      return record && Object.entries(query).every(([k, v]) => record[k] === v)
        ? record
        : null;
    },
    async updateOne(query, update) {
      assert.equal(record, undefined);
      record = { ...query, ...update.$setOnInsert };
    },
  };
}
test("no first account for incorrect credentials, missing settings or preview", async () => {
  const users = fixture();
  for (const args of [
    [email, "wrong", env],
    ["other@example.org", password, env],
    [email, password, {}],
    [email, password, { ...env, VERCEL_ENV: "preview" }],
    [email, "short", { ...env, ADMIN_PASSWORD: "short" }],
  ]) {
    assert.equal(await loginAccount(users, ...args), null);
    assert.equal(await users.findOne({}), null);
  }
});
test("first sign-in stores a hash and never resets an existing password", async () => {
  const users = fixture();
  const admin = await loginAccount(users, email, password, env);
  assert.equal(admin._id, "admin");
  assert.ok(await matches(password, admin.secret));
  const other = token();
  const existing = await loginAccount(users, email, other, {
    ...env,
    ADMIN_PASSWORD: other,
  });
  assert.equal(await matches(other, existing.secret), false);
});
test("disabled users and initialized databases cannot use first sign-in", async () => {
  for (const row of [
    { email, active: false },
    { email: "other@example.org", active: true },
  ])
    assert.equal(await loginAccount(fixture(row), email, password, env), null);
});
