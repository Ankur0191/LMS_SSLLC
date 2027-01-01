"use server";
import { updateTag } from "next/cache";
import { loginAccount } from "../lib/first-login.mjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { db, digest, token, matches, hash } from "../lib/store.mjs";
import { allowed, complete, expiry, videoId } from "../lib/rules.mjs";
import { current } from "../lib/session";
const id = z.uuid();
const email = z.email().max(254);
const password = z.string().min(12).max(128);
const str = (n = 120) => z.string().trim().min(1).max(n);
class Invalid extends Error {}
function requireValue(ok, msg = "Access denied or record unavailable.") {
  if (!ok) throw new Invalid(msg);
}
export async function run(op, back, data) {
  let target = "/";
  try {
    requireValue(/^\/([?][a-zA-Z0-9=&-]*)?$/.test(back));
    target = back;
    const f = Object.fromEntries(data);
    const d = await db(),
      c = (name) => d.collection(name);
    const users = c("users"),
      access = c("access"),
      items = c("items"),
      work = c("work"),
      courses = c("courses");
    const now = new Date(),
      jar = await cookies();
    if (op === "login") {
      const address = email.parse(f.email.trim().toLowerCase());
      const key = digest(address + Math.floor(Date.now() / 600000));
      const limit = await c("limits").findOneAndUpdate(
        { _id: key },
        {
          $inc: { count: 1 },
          $setOnInsert: { until: new Date(+now + 1200000) },
        },
        { upsert: true, returnDocument: "after" },
      );
      requireValue(
        limit.count <= 10,
        "Too many attempts. Try again in 10 minutes.",
      );
      const supplied = z.string().max(128).parse(f.password);
      const account = await loginAccount(users, address, supplied);
      requireValue(
        await matches(supplied, account?.secret),
        "Incorrect email or password.",
      );
      const raw = token();
      const login = await users.updateOne(
        { _id: account._id, active: true, secret: account.secret },
        {
          $set: {
            session: digest(raw),
            until: new Date(+now + 43200000),
            lastLogin: now,
          },
        },
      );
      requireValue(login.matchedCount);
      jar.set("ssllc", raw, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 43200,
        path: "/",
      });
      target = "/";
    } else {
      const me = await current();
      requireValue(me, "Please sign in again.");
      const actor = me._id;
      if (op === "logout") {
        await users.updateOne(
          { _id: actor, session: me.session },
          { $unset: { session: 1, until: 1 } },
        );
        jar.delete("ssllc");
        target = "/";
      } else if (op === "password") {
        requireValue(
          await matches(z.string().max(128).parse(f.old), me.secret),
          "Incorrect current password.",
        );
        requireValue(
          (
            await users.updateOne(
              { _id: actor, session: me.session },
              {
                $set: { secret: await hash(password.parse(f.password)) },
                $unset: { session: 1, until: 1 },
              },
            )
          ).matchedCount,
        );
        jar.delete("ssllc");
        target = "/";
      } else if (["submit", "note", "finish", "ticket"].includes(op)) {
        requireValue(!me.admin);
        if (op === "ticket")
          await c("tickets").insertOne({
            _id: randomUUID(),
            student: actor,
            text: str(2000).parse(f.text),
            created: now,
          });
        else {
          const item = await items.findOne({ _id: id.parse(f.item) });
          requireValue(
            item &&
              allowed(
                await access.findOne({ course: item.course, student: actor }),
              ),
          );
          const filter = { student: actor, item: item._id };
          if (op === "note") {
            await c("notes").updateOne(
              { _id: actor + item._id },
              {
                $set: {
                  ...filter,
                  text: z.string().trim().max(5000).parse(f.text),
                },
              },
              { upsert: true },
            );
          } else {
            const fields = { course: item.course, created: now };
            if (item.kind === "Lecture") {
              requireValue(op === "finish");
              fields.passed = true;
            } else if (item.kind === "Assignment") {
              requireValue(op === "submit");
              fields.answer = str(10000).parse(f.answer);
              fields.passed = false;
              fields.feedback = "";
            } else {
              requireValue(op === "submit");
              const correct = item.questions.filter(
                (q, i) =>
                  z.enum(["A", "B", "C", "D"]).parse(f["q" + i]) === q.key,
              ).length;
              fields.score = Math.floor(
                (100 * correct) / item.questions.length,
              );
              fields.passed = fields.score >= item.threshold;
            }
            await work.updateOne(
              { ...filter, passed: { $ne: true } },
              { $set: fields, $setOnInsert: { _id: randomUUID() } },
              { upsert: true },
            );
          }
        }
      } else {
        requireValue(me.admin);
        const student = async () => {
          const s = await users.findOne({
            _id: id.parse(f.student),
            admin: false,
          });
          requireValue(s);
          return s;
        };
        const course = async () => {
          const a = await courses.findOne({ _id: id.parse(f.course) });
          requireValue(a);
          return a;
        };
        switch (op) {
          case "student":
            await users.insertOne({
              _id: randomUUID(),
              name: str().parse(f.name),
              email: email.parse(f.email.trim().toLowerCase()),
              secret: await hash(password.parse(f.password)),
              active: true,
              admin: false,
            });
            break;
          case "kick":
          case "disable":
          case "enable":
          case "reset": {
            const s = await student();
            const changes =
              op === "reset"
                ? { secret: await hash(password.parse(f.password)) }
                : op === "kick"
                  ? {}
                  : { active: op === "enable" };
            await users.updateOne(
              { _id: s._id },
              { $set: changes, $unset: { session: 1, until: 1 } },
            );
            break;
          }
          case "course":
            await courses.insertOne({
              _id: randomUUID(),
              title: str().parse(f.title),
              description: str(500).parse(f.description),
              created: now,
            });
            updateTag("ssllc-catalog");
            break;
          case "grant":
          case "revoke": {
            const s = await student(),
              a = await course(),
              filter = { student: s._id, course: a._id };
            if (op === "revoke")
              await access.updateOne(filter, { $set: { revoked: true } });
            else {
              const expires = expiry(z.iso.date().parse(f.day));
              requireValue(expires > now, "Choose today or a future date.");
              await access.updateOne(
                filter,
                { $set: { expires, revoked: false, updated: now } },
                { upsert: true },
              );
            }
            break;
          }
          case "payment":
            await c("payments").insertOne({
              student: (await student())._id,
              course: (await course())._id,
              amount: z.coerce
                .number()
                .positive()
                .max(10000000)
                .multipleOf(0.01)
                .parse(f.amount),
              reference: str().parse(f.reference),
              created: now,
            });
            break;
          case "item": {
            const a = await course();
            const row = {
              _id: randomUUID(),
              course: a._id,
              module: str().parse(f.module),
              title: str().parse(f.title),
              kind: z.enum(["Lecture", "Assignment", "Exam"]).parse(f.kind),
              created: now,
            };
            if (row.kind === "Lecture") {
              row.video = videoId(str(500).parse(f.url));
              requireValue(row.video, "Enter a valid YouTube video URL.");
            }
            if (row.kind === "Assignment")
              row.prompt = str(5000).parse(f.prompt);
            if (row.kind === "Exam") {
              row.threshold = z.coerce
                .number()
                .int()
                .min(1)
                .max(100)
                .parse(f.threshold);
              row.questions = str(20000)
                .parse(f.questions)
                .split("\n")
                .map((line) => {
                  const parts = line.split("|").map((v) => v.trim());
                  requireValue(
                    parts.length === 6 &&
                      parts.every(Boolean) &&
                      /^[A-D]$/.test(parts[5]),
                    "Use the six fields shown for each exam question.",
                  );
                  return {
                    question: parts[0],
                    choices: parts.slice(1, 5),
                    key: parts[5],
                  };
                });
            }
            await items.insertOne(row);
            updateTag("ssllc-catalog");
            break;
          }
          case "grade":
            await work
              .updateOne(
                {
                  _id: id.parse(f.work),
                  answer: { $exists: true },
                  created: new Date(f.created),
                },
                {
                  $set: {
                    passed: f.result === "pass",
                    feedback: str(2000).parse(f.feedback),
                  },
                },
              )
              .then((r) =>
                requireValue(
                  r.matchedCount,
                  "Submission changed. Reload and check again.",
                ),
              );
            break;
          case "issue": {
            const s = await student(),
              a = await course(),
              filter = { student: s._id, course: a._id };
            requireValue(
              s.active &&
                allowed(await access.findOne(filter)) &&
                complete(
                  await items.find({ course: a._id }).toArray(),
                  await work.find(filter).toArray(),
                ),
              "All coursework must be completed with active access.",
            );
            await c("certificates").insertOne({
              _id: randomUUID(),
              ...filter,
              name: s.name,
              title: a.title,
              created: now,
            });
            break;
          }
          case "announce":
            await c("announcements").insertOne({
              text: str(2000).parse(f.text),
              created: now,
            });
            break;
          case "reply":
            await c("tickets").updateOne(
              { _id: id.parse(f.ticket) },
              { $set: { reply: str(2000).parse(f.reply) } },
            );
            break;
          default:
            throw new Invalid("Unknown action.");
        }
      }
      await c("events").insertOne({
        actor,
        op,
        created: now,
        subject: [f.student, f.course, f.item, f.work, f.ticket]
          .filter((v) => id.safeParse(v).success)
          .join(" "),
      });
      if (!["logout", "password"].includes(op))
        target += (target.includes("?") ? "&" : "?") + "saved=1";
    }
  } catch (e) {
    const message =
      e instanceof Invalid
        ? e.message
        : e instanceof z.ZodError
          ? "Check the required fields and input formats."
          : e.code === 11000
            ? "This record already exists or is complete."
            : op === "login"
              ? "Sign-in is temporarily unavailable. Contact your administrator."
              : "Unable to save. Check the connection and retry.";
    if (!(e instanceof Invalid || e instanceof z.ZodError))
      console.error("SSLLC action", op, e.name, e.code);
    target +=
      (target.includes("?") ? "&" : "?") +
      "error=" +
      encodeURIComponent(message);
  }
  redirect(target);
}
