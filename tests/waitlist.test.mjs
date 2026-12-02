import {localFetch as fetch} from './local-http.mjs';
// Integration checks against the local server with registrations disabled.
// Run: npm start -- --hostname 127.0.0.1, then npm test.
import test from "node:test";
import assert from "node:assert/strict";
const base = process.env.TEST_ORIGIN || "http://127.0.0.1:3000";
const requestOrigin=process.env.TEST_REQUEST_ORIGIN||base;
const valid = {
  email: "test@example.com",
  audience: "personal",
  consent: true,
  task: "",
};
async function post(body, extraHeaders = {}) {
  return fetch(`${base}/api/waitlist`, {
    method: "POST",
    headers: {
      origin: requestOrigin,
      host: new URL(requestOrigin).host,
      "content-type": "application/json",
      ...extraHeaders,
    },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}
for (const [name, body] of [
  ["invalid email", { ...valid, email: "not-an-email" }],
  ["oversized email", { ...valid, email: `${"x".repeat(250)}@example.com` }],
  ["unknown audience", { ...valid, audience: "other" }],
  ["missing consent", { ...valid, consent: false }],
  ["oversized task", { ...valid, task: "x".repeat(501) }],
  ["honeypot", { ...valid, website: "https://spam.example" }],
  ["null body", "null"],
  ["array body", "[]"],
  ["broken JSON", "{"],
])
  test(`rejects ${name}`, async () => {
    assert.equal((await post(body)).status, 400);
  });
test("rejects cross-origin requests", async () => {
  assert.equal(
    (await post(valid, { origin: "https://untrusted.example" })).status,
    403,
  );
});
test("rejects unsupported content types", async () => {
  assert.equal(
    (await post(valid, { "content-type": "text/plain" })).status,
    415,
  );
});
test("bounds request size", async () => {
  assert.equal((await post({ ...valid, task: "x".repeat(5000) })).status, 413);
});
test("unconfigured waitlist fails closed without claiming success", async () => {
  const response = await post(valid);
  assert.equal(response.status, 503);
  assert.equal(response.headers.get("cache-control"), "no-store");
  const body = await response.json();
  assert.equal(body.ok, undefined);
  assert.match(body.error, /non sono ancora attive/);
});
test("home and privacy are available and not indexable before launch", async () => {
  for (const path of ["/", "/privacy"]) {
    const response = await fetch(`${base}${path}`);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("x-content-type-options"), "nosniff");
    assert.match(await response.text(), /noindex/);
  }
});
