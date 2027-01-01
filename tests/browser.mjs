import { chromium } from "playwright";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
if (!process.env.MONGODB_URI?.endsWith("/ssllc_test"))
  throw Error("Use an isolated ssllc_test database");
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
});
const root = "http://127.0.0.1:3000/";
const email = "student" + Date.now() + "@example.org",
  password = randomBytes(16).toString("hex");
async function page(options = {}) {
  const p = await browser.newPage(options);
  p.setDefaultTimeout(5000);
  await p.route("**/*", (r) => {
    const url = r.request().url();
    if (url.startsWith(root)) return r.continue();
    // Stub only the external player; its viewport must match the app's frame.
    if (url.startsWith("https://www.youtube-nocookie.com/embed/")) {
      return r.fulfill({
        contentType: "text/html",
        body: '<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><style>html,body{margin:0;width:100%;height:100%}main{height:100%;width:100%;background:#1f2937;color:white;display:grid;place-items:center;font:14px system-ui}</style><main>Embedded player layout fixture</main>',
      });
    }
    if (url.startsWith("https://i.ytimg.com/vi/cm40LWuwu9M/")) {
      if (process.env.THUMBNAIL_FIXTURE)
        return r.fulfill({
          path: process.env.THUMBNAIL_FIXTURE,
          contentType: "image/jpeg",
        });
      return r.fulfill({
        contentType: "image/png",
        body: Buffer.from(
          "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jAokAAAAASUVORK5CYII=",
          "base64",
        ),
      });
    }
    return r.abort();
  });
  return p;
}
async function send(p, button, fields = {}) {
  const b = p.getByRole("button", { name: button, exact: true }).first();
  const form = b.locator("..");
  for (const [key, value] of Object.entries(fields)) {
    const input = form.locator('[name="' + key + '"]');
    if (value === true) await input.selectOption({ index: 1 });
    else await input.fill(value);
  }
  await Promise.all([
    p.waitForNavigation({ waitUntil: "domcontentloaded" }),
    b.click(),
  ]);
  const error = await p
    .locator("p[role=alert]")
    .first()
    .textContent({ timeout: 150 })
    .catch(() => null);
  assert.ok(!error, error);
  console.log(button);
}
const go = (p, t) => p.goto(root + "?tab=" + t);
const a = await page(),
  s = await page(),
  b = await page();
async function login(p, admin = false) {
  await p.goto(root);
  await send(
    p,
    "Sign in",
    admin
      ? { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD }
      : { email, password },
  );
  await p.getByText("Welcome,", { exact: false }).waitFor();
}
try {
  if (process.env.PREVIEW_DIR) {
    await mkdir(process.env.PREVIEW_DIR, { recursive: true });
    await a.goto(root);
    await a.screenshot({ path: join(process.env.PREVIEW_DIR, "login.png") });
  }
  await login(a, true);
  assert.equal(
    await a.locator(".desk a").first().getAttribute("href"),
    "/?tab=Review",
  );
  if (process.env.PREVIEW_DIR)
    await a.screenshot({ path: join(process.env.PREVIEW_DIR, "admin.png") });
  await go(a, "Students");
  await a.getByRole("button", { name: "Collapse sidebar" }).click();
  await a.getByRole("button", { name: "Expand sidebar" }).waitFor();
  assert.ok(
    await a
      .locator(".portal-sidebar")
      .evaluate((el) => el.getBoundingClientRect().width <= 80),
  );
  await go(a, "Students");
  await a.getByRole("button", { name: "Expand sidebar" }).waitFor();
  await a.getByRole("button", { name: "Expand sidebar" }).click();
  await a.getByRole("button", { name: "Collapse sidebar" }).waitFor();
  await send(a, "Create student", { name: "Student Tester", email, password });
  const search = a.getByRole("searchbox", {
    name: "Search students by name or email",
  });
  await search.fill("no-such-student");
  await a.getByText("No matching results. Try another search.").waitFor();
  assert.equal(await a.locator(".record-card").count(), 0);
  await a.getByRole("button", { name: "Clear search" }).click();
  await a
    .locator(".record-card")
    .getByText("Student Tester", { exact: true })
    .waitFor();
  const adminMobile = await page({
    viewport: { width: 320, height: 640 },
    isMobile: true,
    hasTouch: true,
    storageState: await a.context().storageState(),
  });
  await go(adminMobile, "Students");
  await adminMobile.getByRole("button", { name: "Open navigation" }).click();
  const adminDrawer = adminMobile.getByRole("dialog", {
    name: "Administration menu",
  });
  await adminDrawer.waitFor();
  assert.equal(await adminDrawer.locator("nav a").count(), 10);
  await adminDrawer
    .getByRole("link", { name: "Enrollments", exact: true })
    .click();
  await adminMobile
    .getByRole("heading", { name: "Course access", exact: true })
    .waitFor();
  assert.ok(
    await adminMobile.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  );
  await adminMobile.close();
  console.log("Admin navigation and student search passed");
  if (process.env.PREVIEW_DIR) {
    await mkdir(process.env.PREVIEW_DIR, { recursive: true });
    await a.setViewportSize({ width: 1440, height: 900 });
    await a.screenshot({
      path: join(process.env.PREVIEW_DIR, "SSLLC-Admin-Students.png"),
    });
  }
  await go(a, "Courses");
  await send(a, "Create course", {
    title: "Marathi Language Proficiency",
    description:
      "Prepare for language proficiency exams with structured essay lessons and practice.",
  });
  await a.locator(".card").first().click();
  for (const [kind, fields] of [
    ["Lecture", { url: "https://www.youtube.com/watch?v=cm40LWuwu9M" }],
    ["Assignment", { prompt: "Write a sum" }],
    ["Exam", { questions: "2+2? | 3 | 4 | 5 | 6 | B" }],
  ]) {
    await a.getByText("+ " + kind, { exact: true }).click();
    if (kind === "Lecture") {
      await a.locator('input[name="url"]').fill(fields.url);
      await a.locator(".url-preview img").waitFor();
      assert.equal(
        await a.locator(".url-preview img").getAttribute("src"),
        "https://i.ytimg.com/vi/cm40LWuwu9M/hqdefault.jpg",
      );
    }
    await send(a, "Add " + kind.toLowerCase(), {
      module: "Essay writing",
      title:
        kind === "Lecture"
          ? "Marathi essay writing · Part 1"
          : kind === "Assignment"
            ? "Practice essay"
            : "Knowledge check",
      ...fields,
    });
  }
  const thumbnailPath = await a
    .locator(".curriculum img")
    .first()
    .getAttribute("src");
  assert.match(thumbnailPath, /^\/thumbnail\/[a-f0-9-]+$/);
  await login(s);
  assert.equal(
    (await s.request.get(root.slice(0, -1) + thumbnailPath)).status(),
    403,
  );
  assert.equal(await s.locator(".card").count(), 0);
  assert.equal(await s.locator(".thumbnail img").count(), 0);
  assert.ok(
    !(await s.content()).includes("cm40LWuwu9M"),
    "Unenrolled student must not receive thumbnail or video IDs",
  );
  await go(a, "Enrollments");
  await send(a, "Grant or extend access", {
    student: true,
    course: true,
    day: "2099-01-01",
  });
  await login(b);
  await s.reload();
  await s.getByText("Welcome back").waitFor();
  const thumb = b.locator(".course-card img").first();
  await thumb.waitFor();
  assert.equal(await thumb.getAttribute("src"), thumbnailPath);
  const thumbnailURL = root.slice(0, -1) + thumbnailPath;
  const initial = await b.request.get(thumbnailURL);
  assert.equal(initial.status(), 200);
  const etag = initial.headers().etag;
  assert.ok(etag);
  const conditional = { headers: { "If-None-Match": etag } };
  assert.equal((await b.request.get(thumbnailURL, conditional)).status(), 304);
  assert.equal((await s.request.get(thumbnailURL, conditional)).status(), 403);
  assert.ok(
    !(await b.content()).includes("cm40LWuwu9M"),
    "Course cards must not expose YouTube IDs",
  );
  await b.waitForFunction(() =>
    [...document.querySelectorAll(".course-card img")].every(
      (img) => img.complete && img.naturalWidth > 0,
    ),
  );
  const out = process.env.PREVIEW_DIR;
  assert.equal(
    await b.locator(".home-rail .desk").first().locator("a").count(),
    3,
  );
  for (const width of [320, 390, 1024, 1440]) {
    await b.setViewportSize({ width, height: 844 });
    assert.ok(
      await b.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
      "Dashboard overflow at " + width,
    );
    if (out && width === 390)
      await b.screenshot({ path: join(out, "dashboard.png"), fullPage: true });
  }
  if (out) {
    await mkdir(out, { recursive: true });
    await b.setViewportSize({ width: 1440, height: 900 });
    await b.screenshot({ path: join(out, "SSLLC-Course-Cards.png") });
  }
  await b.locator(".card").first().click();
  await b.locator(".curriculum img").waitFor();
  assert.equal(
    await b.locator(".curriculum img").getAttribute("src"),
    thumbnailPath,
  );
  assert.ok(
    !(await b.content()).includes("cm40LWuwu9M"),
    "Course overview must not expose YouTube IDs",
  );
  if (out) {
    await b.waitForFunction(() =>
      [...document.querySelectorAll(".thumbnail img")].every(
        (img) => img.complete && img.naturalWidth > 0,
      ),
    );
    await b.screenshot({ path: join(out, "SSLLC-Course-Preview.png") });
    await b.setViewportSize({ width: 390, height: 844 });
    assert.ok(
      await b.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
      "Mobile layout must not overflow",
    );
    await b.screenshot({
      path: join(out, "SSLLC-Mobile-Preview.png"),
      fullPage: true,
    });
    await b.setViewportSize({ width: 1440, height: 900 });
  }
  await b
    .locator(".curriculum")
    .getByText("Marathi essay writing · Part 1", { exact: true })
    .click();
  await b.waitForURL((url) => url.searchParams.has("item"));
  const lectureURL = b.url();
  await b.getByRole("button", { name: "Play lecture" }).click();
  await b.locator("iframe").waitFor();
  assert.equal(
    await b.locator("iframe").getAttribute("src"),
    "https://www.youtube-nocookie.com/embed/cm40LWuwu9M?rel=0&playsinline=1&autoplay=1",
  );
  // Test fresh mobile navigation, touch layout, and orientation changes.
  const mobile = await page({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
    storageState: await b.context().storageState(),
  });
  await mobile.goto(lectureURL);
  const poster = mobile.getByRole("button", { name: "Play lecture" });
  await poster.waitFor();
  assert.equal(await mobile.locator("iframe").count(), 0);
  await poster.tap();
  await mobile.locator("iframe").waitFor();
  await mobile.getByRole("button", { name: "Expand" }).tap();
  assert.equal((await mobile.locator("iframe").boundingBox()).width, 390);
  await mobile.getByRole("button", { name: "Restore" }).tap();
  await mobile.getByRole("button", { name: "Reload player" }).tap();
  await mobile.locator("iframe").waitFor();
  for (const [width, height] of [
    [320, 640],
    [360, 800],
    [390, 844],
    [430, 932],
    [844, 390],
    [390, 844],
  ]) {
    await mobile.setViewportSize({ width, height });
    await mobile.waitForFunction(() => {
      const frame = document.querySelector(".player-frame");
      const iframe = frame.querySelector("iframe");
      const f = frame.getBoundingClientRect(),
        i = iframe.getBoundingClientRect();
      return (
        Math.abs(f.width - i.width) < 1 &&
        Math.abs(f.height - i.height) < 1 &&
        Math.abs(f.left - i.left) < 1 &&
        Math.abs(f.top - i.top) < 1 &&
        i.width >= 200 &&
        i.height >= 200
      );
    });
    assert.ok(
      await mobile.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
      "Mobile lecture must not overflow",
    );
    const player = mobile.locator(".player-frame iframe");
    const box = await player.boundingBox();
    const inner = await player.contentFrame().locator("main").boundingBox();
    assert.ok(
      Math.abs(box.width - inner.width) < 2 &&
        Math.abs(box.height - inner.height) < 2,
      "Embedded document fills the iframe",
    );
    if (width <= 900) {
      await mobile.getByRole("button", { name: "Open navigation" }).click();
      const drawer = mobile.getByRole("dialog", { name: "Student menu" });
      await drawer.waitFor();
      await mobile.waitForFunction(
        () =>
          Math.abs(
            document
              .querySelector(".portal-mobile-drawer")
              .getBoundingClientRect().left,
          ) < 1,
      );
      assert.equal(await drawer.locator("nav a").count(), 6);
      assert.ok(
        await drawer.locator("nav").evaluate((nav) => {
          const viewport = nav.getBoundingClientRect();
          return [...nav.querySelectorAll("a")].every((a) => {
            const r = a.getBoundingClientRect();
            return (
              r.left >= viewport.left - 1 &&
              r.right <= viewport.right + 1 &&
              r.height >= 44
            );
          });
        }),
        "Drawer links should fit horizontally and remain touch friendly",
      );
      await mobile.keyboard.press("Escape");
      await drawer.waitFor({ state: "hidden" });
      await mobile.locator(".hamburger[aria-expanded=false]").waitFor();
      assert.equal(
        await mobile
          .getByRole("button", { name: "Open navigation" })
          .getAttribute("aria-expanded"),
        "false",
      );
      assert.equal(
        await mobile.evaluate(
          () => getComputedStyle(document.documentElement).scrollbarWidth,
        ),
        "none",
      );
      assert.ok(
        await mobile.evaluate(async () => {
          window.scrollTo(0, document.documentElement.scrollHeight);
          await new Promise((r) => requestAnimationFrame(r));
          const scrolled = window.scrollY > 0;
          window.scrollTo(0, 0);
          return scrolled;
        }),
        "Scrollbar hidden but page remains scrollable",
      );
      if (width <= 780)
        assert.ok(
          await mobile
            .getByRole("button", { name: "Mark complete" })
            .evaluate((el) => {
              const r = el.getBoundingClientRect();
              return (
                r.height >= 44 &&
                Math.abs(
                  r.width -
                    el.closest(".completion-action").getBoundingClientRect()
                      .width,
                ) < 1
              );
            }),
          "Completion button must fill its row and be touch-friendly",
        );
    }
    console.log(
      "Player viewport",
      width,
      height,
      Math.round(box.width),
      Math.round(box.height),
    );
  }
  if (out)
    await mobile.screenshot({
      path: join(out, "SSLLC-Mobile-Lecture-Layout.png"),
      fullPage: true,
    });
  if (out) {
    await mobile.getByRole("button", { name: "Open navigation" }).click();
    await mobile.waitForFunction(
      () =>
        Math.abs(
          document
            .querySelector(".portal-mobile-drawer")
            .getBoundingClientRect().left,
        ) < 1,
    );
    await mobile.screenshot({
      path: join(out, "SSLLC-Mobile-Menu.png"),
      animations: "disabled",
    });
    await mobile.getByRole("button", { name: "Close navigation" }).click();
  }
  await mobile.close();
  await send(b, "Mark complete");
  assert.equal(await b.locator(".curriculum a[aria-current=page]").count(), 1);
  await b
    .locator(".curriculum")
    .getByText("Practice essay", { exact: true })
    .click();
  await send(b, "Submit assignment", { answer: "1+1" });
  await b
    .locator(".curriculum")
    .getByText("Knowledge check", { exact: true })
    .click();
  await b.getByLabel("4", { exact: true }).check();
  await send(b, "Submit exam");
  await go(a, "Review");
  await send(a, "Save review", { feedback: "Good" });
  await go(a, "Enrollments");
  await send(a, "Issue certificate");
  await go(b, "Certificates");
  await b.locator(".line").click();
  await b.getByText("Certificate of completion").waitFor();
  await send(a, "Revoke access");
  assert.equal((await b.request.get(thumbnailURL, conditional)).status(), 403);
  await b.goto(lectureURL);
  assert.equal(
    (await b.request.get(root.slice(0, -1) + thumbnailPath)).status(),
    403,
  );
  assert.equal(await b.locator("iframe").count(), 0);
  assert.equal(await b.locator(".thumbnail img").count(), 0);
  assert.ok(!(await b.content()).includes("cm40LWuwu9M"));
  assert.equal(
    (
      await b.request.get(
        root + "check?item=" + new URL(lectureURL).searchParams.get("item"),
      )
    ).status(),
    403,
  );
  console.log("Browser flow passed");
} finally {
  await browser.close();
}
