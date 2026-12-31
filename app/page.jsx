import {
  BookOpen,
  GraduationCap,
  LayoutGrid,
  Users,
  Wallet,
  CircleHelp,
  ShieldCheck,
  ClipboardCheck,
  LogOut,
  Award,
  Settings,
  ArrowUpRight,
  Activity,
  PlayCircle,
  LibraryBig,
} from "lucide-react";
import { db } from "../lib/store.mjs";
import { current } from "../lib/session";
import { complete, allowed } from "../lib/rules.mjs";
import { run } from "./actions";
import { redirect } from "next/navigation";
import Watch from "./watch";
const date = (d) =>
  d.toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
  });
const brand = (
  <strong className="brand">
    <GraduationCap size={32} />
    SSLLC
  </strong>
);
const field = (name, label, type = "text", props = {}) => (
  <label>
    {label}
    <input type={type} name={name} required {...props} />
  </label>
);
const area = (name, label, props = {}) => (
  <label>
    {label}
    <textarea name={name} required {...props} />
  </label>
);
const pass = field("password", "New password", "password", {
  minLength: 12,
  maxLength: 128,
  placeholder: "At least 12 characters",
  autoComplete: "new-password",
});
function Form({ op, back = "/", children, label, values = {}, inline }) {
  return (
    <form className={inline ? "inline" : ""} action={run.bind(null, op, back)}>
      {Object.entries(values).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      {children}
      <button>{label}</button>
    </form>
  );
}
function Empty({ children }) {
  return (
    <article className="empty">
      <LibraryBig />
      {children}
    </article>
  );
}
export default async function Page({ searchParams }) {
  const q = await searchParams;
  const u = await current();
  const notice = q.error ? (
    <p role="alert">{q.error}</p>
  ) : q.saved ? (
    <p role="status">Changes saved</p>
  ) : null;
  if (!u)
    return (
      <div className="login">
        <section>
          {brand}
          <div>
            <small>Learning portal</small>
            <h1>Welcome back</h1>
            <p>Sign in with the account your administrator created.</p>
            {notice}
            <Form op="login" label="Sign in">
              {field("email", "Email address", "email", {
                autoComplete: "username",
              })}
              {field("password", "Password", "password", {
                autoComplete: "current-password",
              })}
            </Form>
          </div>
          <footer>Need access? Contact your SSLLC administrator.</footer>
        </section>
        <div className="art">
          <div className="orbit" />
          <div className="book">
            <i />
            <i />
            <i />
          </div>
        </div>
      </div>
    );
  const d = await db(),
    a = u.admin;
  const menu = {
    Overview: LayoutGrid,
    Courses: BookOpen,
    ...(a
      ? {
          Students: Users,
          Enrollments: ShieldCheck,
          Payments: Wallet,
          Review: ClipboardCheck,
          Activity,
        }
      : { Assessments: ClipboardCheck }),
    Certificates: Award,
    Support: CircleHelp,
    Account: Settings,
  };
  const tab = Object.hasOwn(menu, q.tab) ? q.tab : "Overview";
  const base = "/?tab=" + tab;
  const all = (name, filter = {}, opts = {}) =>
    d.collection(name).find(filter, opts).toArray();
  const own = a ? {} : { student: u._id };
  const [grants, students, results] = await Promise.all([
    all("access", own),
    a
      ? all(
          "users",
          { admin: false },
          { projection: { secret: 0, session: 0 }, sort: { name: 1 } },
        )
      : [u],
    all("work", own, { projection: { answer: 0 } }),
  ]);
  const active = grants.filter((g) => allowed(g));
  const courses = await all(
    "courses",
    a ? {} : { _id: { $in: active.map((g) => g.course) } },
    { sort: { created: -1 } },
  );
  const rows = await all(
    "items",
    { course: { $in: courses.map((x) => x._id) } },
    {
      projection: { title: 1, module: 1, course: 1, kind: 1 },
      sort: { created: 1 },
    },
  );
  const course = courses.find((x) => x._id === q.course);
  const items = rows.filter((i) => i.course === course?._id);
  const selected = items.find((i) => i._id === q.item);
  const back =
    base +
    (course ? "&course=" + course._id : "") +
    (selected ? "&item=" + selected._id : "");
  const form = (op, label, values = {}, children) => (
    <Form {...{ op, label, values, children, back }} inline={!children} />
  );
  const person = (s) => students.find((x) => x._id === s)?.name;
  const title = (c) => courses.find((x) => x._id === c)?.title;
  const result = (i) =>
    results.find((r) => r.item === i._id && r.student === u._id);
  const pick = (key, label, list) => (
    <label>
      {label}
      <select name={key} required defaultValue="">
        <option disabled value="">
          Select {label.toLowerCase()}
        </option>
        {list.map((x) => (
          <option key={x._id} value={x._id}>
            {x.title || x.name + " · " + x.email}
          </option>
        ))}
      </select>
    </label>
  );
  const pair = (
    <>
      {pick("student", "Student", students)}
      {pick("course", "Course", courses)}
    </>
  );
  const cards = (
    <div className="grid">
      {courses.map((x, i) => {
        const content = rows.filter((y) => y.course === x._id);
        const done = content.filter((y) => result(y)?.passed).length;
        return (
          <a
            className="card"
            key={x._id}
            href={"/?tab=Courses&course=" + x._id}
          >
            <div className={"cover c" + (i % 3)}>
              <BookOpen />
              <ArrowUpRight />
            </div>
            <section>
              <h3>{x.title}</h3>
              <p>{x.description}</p>
              {a ? (
                <small>
                  {content.length} lessons ·{" "}
                  {active.filter((g) => g.course === x._id).length} enrolled
                </small>
              ) : (
                <>
                  <progress max={content.length || 1} value={done} />
                  <p>
                    {done} of {content.length} completed · Until{" "}
                    {date(active.find((g) => g.course === x._id).expires)}
                  </p>
                </>
              )}
            </section>
          </a>
        );
      })}
    </div>
  );
  const link = (i) => (
    <a
      className="line"
      key={i._id}
      href={"/?tab=Courses&course=" + i.course + "&item=" + i._id}
    >
      {i.kind === "Lecture" ? <PlayCircle /> : <ClipboardCheck />}
      <div>
        <small>
          {tab === "Assessments" ? title(i.course) : i.module} · {i.kind}
        </small>
        <h3>{i.title}</h3>
      </div>
      <span>
        {result(i)?.passed ? "Completed" : result(i) ? "Review" : "Open"} ↗
      </span>
    </a>
  );
  let view;
  if (tab === "Overview") {
    const news = await all(
      "announcements",
      {},
      { sort: { created: -1 }, limit: 10 },
    );
    const stats = a
      ? {
          Students: students.length,
          Courses: courses.length,
          "Active enrollments": active.length,
        }
      : {
          Courses: courses.length,
          Completed: rows.filter((i) => result(i)?.passed).length,
          "Pending assessments": rows.filter(
            (i) => i.kind !== "Lecture" && !result(i)?.passed,
          ).length,
        };
    view = (
      <>
        <div className="banner">
          <small>{a ? "Administration" : "Learning dashboard"}</small>
          <h1>Welcome, {u.name.split(" ")[0]}</h1>
          <div className="stats">
            {Object.entries(stats).map(([k, v]) => (
              <div key={k}>
                <b>{v}</b>
                {k}
              </div>
            ))}
          </div>
        </div>
        <h2>{a ? "Manage courses" : "My courses"}</h2>
        {courses.length ? (
          cards
        ) : (
          <Empty>
            {a ? (
              <a href="/?tab=Courses">Create your first course ↗</a>
            ) : (
              "No active enrollments. Contact your administrator."
            )}
          </Empty>
        )}
        <h2>Announcements</h2>
        {a &&
          form(
            "announce",
            "Publish",
            {},
            area("text", "Message to all students"),
          )}
        {!news.length && !a && <Empty>No announcements yet.</Empty>}
        {news.map((n) => (
          <article key={String(n._id)}>
            <small>{date(n.created)}</small>
            <p>{n.text}</p>
          </article>
        ))}
      </>
    );
  }
  if (tab === "Students")
    view = (
      <>
        {form(
          "student",
          "Create student",
          {},
          <>
            {field("name", "Full name")}
            {field("email", "Email", "email")}
            {pass}
          </>,
        )}
        {students.map((s) => (
          <article key={s._id}>
            <h3>{s.name}</h3>
            <p>
              {s.email} · {s.active ? "Active" : "Suspended"} ·{" "}
              {s.until > new Date() ? "Signed in" : "Signed out"}
            </p>
            {form(
              s.active ? "disable" : "enable",
              s.active ? "Suspend" : "Activate",
              { student: s._id },
            )}
            {form("kick", "Force logout", { student: s._id })}
            <details>
              <summary>Reset password</summary>
              {form("reset", "Reset and sign out", { student: s._id }, pass)}
            </details>
          </article>
        ))}
      </>
    );
  if (tab === "Courses" && !course)
    view = (
      <>
        {a &&
          form(
            "course",
            "Create course",
            {},
            <>
              {field("title", "Course title")}
              {area("description", "Description")}
            </>,
          )}
        {courses.length ? cards : <Empty>No courses yet.</Empty>}
      </>
    );
  if (tab === "Courses" && course) {
    let lesson;
    if (selected) {
      const i = await d.collection("items").findOne({ _id: selected._id });
      const r = result(i),
        values = { item: i._id };
      const note = await d.collection("notes").findOne({ _id: u._id + i._id });
      lesson = (
        <article>
          <small>
            {i.module} · {i.kind}
          </small>
          <h2>{i.title}</h2>
          {i.kind === "Lecture" && (
            <>
              <Watch video={i.video} item={i._id} user={u._id} />
              {!a && !r?.passed && form("finish", "Mark complete", values)}
            </>
          )}
          {i.kind === "Assignment" && (
            <>
              <p>{i.prompt}</p>
              {r?.feedback && <p>Feedback · {r.feedback}</p>}
              {!a &&
                !r?.passed &&
                form(
                  "submit",
                  r ? "Resubmit" : "Submit assignment",
                  values,
                  area("answer", "Your answer", {
                    defaultValue: (
                      await d
                        .collection("work")
                        .findOne({ student: u._id, item: i._id })
                    )?.answer,
                  }),
                )}
            </>
          )}
          {i.kind === "Exam" && (
            <>
              <p>
                Pass mark {i.threshold}%{" "}
                {r && "· Latest score " + r.score + "%"}
              </p>
              {a
                ? i.questions.map((x, j) => (
                    <p key={j}>
                      {x.question} · {x.key}
                    </p>
                  ))
                : !r?.passed &&
                  form(
                    "submit",
                    "Submit exam",
                    values,
                    i.questions.map((x, j) => (
                      <fieldset key={j}>
                        <legend>{x.question}</legend>
                        {x.choices.map((choice, k) => (
                          <label className="option" key={k}>
                            <input
                              type="radio"
                              name={"q" + j}
                              value={"ABCD"[k]}
                              required
                            />
                            {choice}
                          </label>
                        ))}
                      </fieldset>
                    )),
                  )}
            </>
          )}
          {r?.passed && <p role="status">Completed</p>}
          {!a &&
            form(
              "note",
              "Save notes",
              values,
              area("text", "Private notes", {
                defaultValue: note?.text,
                required: false,
              }),
            )}
        </article>
      );
    }
    view = (
      <>
        <a href={base}>← All courses</a>
        <h2>{course.title}</h2>
        {a && (
          <div className="add">
            {["Lecture", "Assignment", "Exam"].map((kind) => (
              <details key={kind}>
                <summary>+ {kind}</summary>
                {form(
                  "item",
                  "Add " + kind.toLowerCase(),
                  { kind, course: course._id },
                  <>
                    {field("module", "Module")}
                    {field("title", "Title")}
                    {kind === "Lecture" ? (
                      field("url", "YouTube URL", "url")
                    ) : kind === "Assignment" ? (
                      area("prompt", "Instructions")
                    ) : (
                      <>
                        {field("threshold", "Pass mark (%)", "number", {
                          min: 1,
                          max: 100,
                          defaultValue: 60,
                        })}
                        {area(
                          "questions",
                          "One line per question · Question | A | B | C | D | Correct letter",
                          { placeholder: "2 + 2? | 3 | 4 | 5 | 6 | B" },
                        )}
                      </>
                    )}
                  </>,
                )}
              </details>
            ))}
          </div>
        )}
        {lesson}
        {items.length ? items.map(link) : <Empty>No lessons yet.</Empty>}
      </>
    );
  }
  if (tab === "Assessments")
    view = rows.some((i) => i.kind !== "Lecture") ? (
      rows.filter((i) => i.kind !== "Lecture").map(link)
    ) : (
      <Empty>No assessments yet.</Empty>
    );
  if (tab === "Enrollments")
    view = (
      <>
        {form(
          "grant",
          "Grant or extend access",
          {},
          <>
            {pair}
            {field("day", "Access through (IST)", "date")}
          </>,
        )}
        {grants.map((g) => {
          const list = rows.filter((i) => i.course === g.course),
            res = results.filter((r) => r.student === g.student),
            v = { student: g.student, course: g.course };
          return (
            <article key={String(g._id)}>
              <h3>
                {person(g.student)} · {title(g.course)}
              </h3>
              <p>
                {allowed(g) ? "Active" : g.revoked ? "Revoked" : "Expired"} ·{" "}
                {date(g.expires)} ·{" "}
                {
                  list.filter((i) =>
                    res.some((r) => r.item === i._id && r.passed),
                  ).length
                }
                /{list.length} completed
              </p>
              {allowed(g) && form("revoke", "Revoke access", v)}
              {allowed(g) &&
                complete(list, res) &&
                form("issue", "Issue certificate", v)}
            </article>
          );
        })}
      </>
    );
  if (tab === "Payments") {
    const pay = await all("payments", {}, { sort: { created: -1 } });
    view = (
      <>
        <h2>
          ₹{pay.reduce((s, x) => s + Math.round(x.amount * 100), 0) / 100}{" "}
          received
        </h2>
        {form(
          "payment",
          "Record offline payment",
          {},
          <>
            {pair}
            {field("amount", "Amount (₹)", "number", { min: 0.01, step: 0.01 })}
            {field("reference", "Receipt reference")}
          </>,
        )}
        {pay.map((x) => (
          <article key={String(x._id)}>
            {person(x.student)} · {title(x.course)} · ₹{x.amount} ·{" "}
            {x.reference} · {date(x.created)}
          </article>
        ))}
      </>
    );
  }
  if (tab === "Review") {
    const pending = await all("work", {
      answer: { $exists: true },
      passed: false,
    });
    view = pending.length ? (
      pending.map((x) => (
        <article key={x._id}>
          <h3>
            {person(x.student)} · {rows.find((i) => i._id === x.item)?.title}
          </h3>
          <p>{x.answer}</p>
          {form(
            "grade",
            "Save review",
            { work: x._id, created: x.created.toISOString() },
            <>
              {area("feedback", "Feedback", { defaultValue: x.feedback })}
              <select name="result">
                <option value="pass">Pass</option>
                <option value="retry">Request revision</option>
              </select>
            </>,
          )}
        </article>
      ))
    ) : (
      <Empty>No assignments awaiting review.</Empty>
    );
  }
  if (tab === "Activity")
    view = (await all("events", {}, { sort: { created: -1 }, limit: 100 })).map(
      (e) => (
        <article key={String(e._id)}>
          {person(e.actor) || "Administrator"} · {e.op} ·{" "}
          {e.created.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST
          <p>{e.subject}</p>
        </article>
      ),
    );
  if (tab === "Support")
    view = (
      <>
        {!a &&
          form("ticket", "Send request", {}, area("text", "How can we help?"))}
        {(await all("tickets", own, { sort: { created: -1 } })).map((t) => (
          <article key={t._id}>
            <small>
              {person(t.student)} · {date(t.created)}
            </small>
            <p>{t.text}</p>
            {t.reply ? (
              <b>{t.reply}</b>
            ) : a ? (
              form(
                "reply",
                "Reply",
                { ticket: t._id },
                area("reply", "Response"),
              )
            ) : (
              "Awaiting reply"
            )}
          </article>
        ))}
      </>
    );
  if (tab === "Account")
    view = (
      <>
        <h2>{u.name}</h2>
        <p>{u.email}</p>
        {form(
          "password",
          "Change password and sign out",
          {},
          <>
            {field("old", "Current password", "password")}
            {pass}
          </>,
        )}
      </>
    );
  if (tab === "Certificates") {
    const certs = await all("certificates", own);
    view = certs.length ? (
      certs.map((x) => (
        <a className="line" key={x._id} href={"/verify/" + x._id}>
          <Award />
          {x.name} · {x.title}
          <span>View certificate ↗</span>
        </a>
      ))
    ) : (
      <Empty>No certificates issued yet.</Empty>
    );
  }
  return (
    <div className="shell">
      <aside>
        {brand}
        <nav>
          {Object.entries(menu).map(([key, Icon]) => (
            <a
              className={tab === key ? "active" : ""}
              key={key}
              href={"/?tab=" + key}
            >
              <Icon size={18} />
              {key}
            </a>
          ))}
        </nav>
        <Form
          op="logout"
          label={
            <>
              <LogOut size={17} />
              Sign out
            </>
          }
          inline
        />
      </aside>
      <main>
        <header>
          <h2>{tab}</h2>
          <a href="/?tab=Account">
            <span>{a ? "Super admin" : u.name}</span>
            <b>{u.name[0]}</b>
          </a>
        </header>
        {notice}
        {view}
      </main>
    </div>
  );
}
