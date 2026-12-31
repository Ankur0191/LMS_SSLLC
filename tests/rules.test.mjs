import test from "node:test";
import assert from "node:assert/strict";
import { allowed, expiry, videoId, complete } from "../lib/rules.mjs";
test("only individual YouTube videos", () => {
  assert.equal(videoId("https://youtu.be/abc12345678?list=abc"), "abc12345678");
  assert.equal(
    videoId("https://www.youtube.com/watch?v=abc12345678"),
    "abc12345678",
  );
  for (const s of [
    "https://youtube.com.evil.com/watch?v=abc12345678",
    "https://youtube.com/playlist?list=abc",
    "bad",
  ])
    assert.equal(videoId(s), null);
});
test("India end of day and revocation", () => {
  const expires = expiry("2026-01-10");
  assert.equal(expires.toISOString(), "2026-01-10T18:29:59.999Z");
  assert.ok(allowed({ expires }, new Date(+expires - 1)));
  assert.ok(!allowed({ expires }, expires));
  assert.ok(!allowed({ revoked: true, expires }, new Date(0)));
  assert.ok(!allowed(null));
});
test("no certificate for empty or incomplete course", () => {
  assert.ok(!complete([], []));
  assert.ok(!complete([{ _id: "a" }], [{ item: "b", passed: true }]));
  assert.ok(complete([{ _id: "a" }], [{ item: "a", passed: true }]));
});

test("YouTube playback limits recommendations and validates video IDs", async () => {
  const { youtubeEmbedUrl } = await import("../lib/rules.mjs");
  assert.equal(
    youtubeEmbedUrl("cm40LWuwu9M"),
    "https://www.youtube-nocookie.com/embed/cm40LWuwu9M?rel=0&playsinline=1",
  );
  assert.equal(youtubeEmbedUrl("invalid?rel=1"), undefined);
});
