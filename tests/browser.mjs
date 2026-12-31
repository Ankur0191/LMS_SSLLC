import { chromium } from "playwright";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
if (!process.env.MONGODB_URI?.endsWith("/ssllc_test"))
  throw Error("Use an isolated ssllc_test database");
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
});
const root = "http://127.0.0.1:3000/";
const email = "student" + Date.now() + "@example.org",
  password = randomBytes(16).toString("hex");
async function page() {
  const p = await browser.newPage();
  p.setDefaultTimeout(5000);
  await p.route("**/*", (r) =>
    r.request().url().startsWith(root) ? r.continue() : r.abort(),
  );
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
  await login(a, true);
  await go(a, "Students");
  await send(a, "Create student", { name: "Student Tester", email, password });
  await go(a, "Courses");
  await send(a, "Create course", {
    title: "Mathematics",
    description: "Algebra and geometry",
  });
  await a.locator(".card").first().click();
  for (const [kind, fields] of [
    ["Lecture", { url: "https://www.youtube.com/watch?v=cm40LWuwu9M" }],
    ["Assignment", { prompt: "Write a sum" }],
    ["Exam", { questions: "2+2? | 3 | 4 | 5 | 6 | B" }],
  ]) {
    await a.getByText("+ " + kind, { exact: true }).click();
    await send(a, "Add " + kind.toLowerCase(), {
      module: "Introduction",
      title: kind + " one",
      ...fields,
    });
  }
  await login(s);
  assert.equal(await s.locator(".card").count(), 0);
  await go(a, "Enrollments");
  await send(a, "Grant or extend access", {
    student: true,
    course: true,
    day: "2099-01-01",
  });
  await login(b);
  await s.reload();
  await s.getByText("Welcome back").waitFor();
  await b.locator(".card").first().click();

  await b.getByText("Lecture one").click();
  const lectureURL = b.url();
  assert.equal(await b.locator("iframe").count(), 1);
  assert.equal(
    await b.locator("iframe").getAttribute("src"),
    "https://www.youtube-nocookie.com/embed/cm40LWuwu9M",
  );
  await send(b, "Mark complete");
  await b.getByText("Assignment one").click();
  await send(b, "Submit assignment", { answer: "1+1" });
  await b.getByText("Exam one").click();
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
  await b.goto(lectureURL);
  assert.equal(await b.locator("iframe").count(), 0);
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
