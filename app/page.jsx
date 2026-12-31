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
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Play,
  Plus,
  Clock3,
  ChevronDown,
} from "lucide-react";
import { db } from "../lib/store.mjs";
import { current } from "../lib/session";
import { complete, allowed } from "../lib/rules.mjs";
import { run } from "./actions";
import Watch from "./watch";
import { Thumbnail, LectureUrlField } from "./thumbnail";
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
  const itemHref = (i) => "/?tab=Courses&course=" + i.course + "&item=" + i._id;
  const cards = (
    <div className="grid">
      {courses.map((x) => {
        const content = rows.filter((y) => y.course === x._id);
        const lecture = content.find((y) => y.kind === "Lecture");
        const done = content.filter((y) => result(y)?.passed).length;
        const enrollment = active.find((g) => g.course === x._id);
        return (
          <a
            className="card course-card"
            key={x._id}
            href={"/?tab=Courses&course=" + x._id}
          >
            <Thumbnail itemId={lecture?._id} title={lecture?.title} />
            <section>
              <div className="course-meta">
                <span>
                  <BookOpen size={14} /> {content.length}{" "}
                  {content.length === 1 ? "item" : "items"}
                </span>
                {a ? (
                  <span>
                    {active.filter((g) => g.course === x._id).length} enrolled
                  </span>
                ) : (
                  <span>
                    <Clock3 size={14} />{" "}
                    {enrollment ? date(enrollment.expires) : "Expired"}
                  </span>
                )}
              </div>
              <h3>{x.title}</h3>
              <p className="course-description">{x.description}</p>
              {!a && (
                <div className="progress-block">
                  <div>
                    <span>Course progress</span>
                    <b>
                      {content.length
                        ? Math.round((done / content.length) * 100)
                        : 0}
                      %
                    </b>
                  </div>
                  <progress
                    aria-label="Course progress"
                    max={content.length || 1}
                    value={done}
                  />
                </div>
              )}
              <div className="course-cta">
                {a
                  ? "Manage course"
                  : done === 0
                    ? "Start learning"
                    : done === content.length
                      ? "Review course"
                      : "Continue learning"}
                <ArrowUpRight size={16} />
              </div>
            </section>
          </a>
        );
      })}
    </div>
  );
  const link = (i, sequence) => {
    const isCurrent = selected?._id === i._id;
    const status = result(i);
    return (
      <a
        className={"line lesson-link" + (isCurrent ? " current-lesson" : "")}
        aria-current={isCurrent ? "page" : undefined}
        key={i._id}
        href={itemHref(i)}
      >
        {i.kind === "Lecture" ? (
          <Thumbnail itemId={i._id} title={i.title} compact />
        ) : (
          <div className="assessment-icon">
            <ClipboardCheck size={20} />
          </div>
        )}
        <div className="lesson-link-text">
          <small>
            {sequence !== undefined ? "Lesson " + sequence + " · " : ""}
            {tab === "Assessments" ? title(i.course) + " · " : ""}
            {i.kind}
          </small>
          <h3>{i.title}</h3>
          {status?.passed ? (
            <span className="lesson-state completed">
              <CheckCircle2 size={13} />
              Completed
            </span>
          ) : status ? (
            <span className="lesson-state">Submitted</span>
          ) : isCurrent ? (
            <span className="lesson-state current">Now viewing</span>
          ) : null}
        </div>
        <ChevronRight size={16} className="lesson-arrow" aria-hidden="true" />
      </a>
    );
  };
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
        <div className="welcome-row">
          <div>
            <h1>Welcome, {u.name.split(" ")[0]}</h1>
            <p>
              {a
                ? "Manage your academy and student access."
                : "Pick up where you left off."}
            </p>
          </div>
          {a && (
            <a className="primary-link" href="/?tab=Courses">
              <Plus size={17} /> Manage courses
            </a>
          )}
        </div>
        <div className="dashboard-stats">
          {Object.entries(stats).map(([k, v], index) => {
            const MetricIcon = (
              a
                ? [Users, BookOpen, ShieldCheck]
                : [BookOpen, CheckCircle2, ClipboardCheck]
            )[index];
            return (
              <article className="stat-card" key={k}>
                <div className="stat-icon">
                  <MetricIcon size={20} />
                </div>
                <div>
                  <small>{k}</small>
                  <b>{v}</b>
                </div>
              </article>
            );
          })}
        </div>
        <div className="section-heading">
          <h2>{a ? "Your courses" : "My courses"}</h2>
          {courses.length > 0 && (
            <a href="/?tab=Courses">
              View all <ChevronRight size={15} />
            </a>
          )}
        </div>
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
        {a && (
          <details
            className="creation-panel"
            open={courses.length === 0 || undefined}
          >
            <summary>
              <Plus size={18} /> Create a new course <ChevronDown size={16} />
            </summary>
            {form(
              "course",
              "Create course",
              {},
              <>
                {field("title", "Course title")}
                {area("description", "Description")}
              </>,
            )}
          </details>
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
        <article className="lesson-detail">
          <div className="lesson-heading">
            <small>
              {i.module} / {i.kind}
            </small>
            <h2>{i.title}</h2>
          </div>
          {i.kind === "Lecture" && (
            <>
              <Watch
                key={i._id}
                video={i.video}
                item={i._id}
                user={u._id}
                title={i.title}
              />
              {!a && !r?.passed && (
                <div className="completion-action">
                  {form("finish", "Mark complete", values)}
                </div>
              )}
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
          {!a && (
            <details className="notes-panel">
              <summary>
                Private notes <ChevronDown size={16} />
              </summary>
              {form(
                "note",
                "Save notes",
                values,
                area("text", "Your notes", {
                  defaultValue: note?.text,
                  required: false,
                }),
              )}
            </details>
          )}
        </article>
      );
    }
    const modules = new Map();
    for (const i of items) {
      const name = i.module || "Course content";
      if (!modules.has(name)) modules.set(name, []);
      modules.get(name).push(i);
    }
    const finished = items.filter((i) => result(i)?.passed).length;
    const lessonIndex = items.findIndex((i) => i._id === selected?._id);
    const curriculum = (
      <section className="curriculum" aria-label="Course content">
        <div className="curriculum-header">
          <h2>Course content</h2>
          <small>
            {items.length} {items.length === 1 ? "item" : "items"}
            {!a && " · " + finished + " completed"}
          </small>
          {!a && items.length > 0 && (
            <progress
              max={items.length}
              value={finished}
              aria-label="Course progress"
            />
          )}
        </div>
        {items.length ? (
          Array.from(modules, ([name, lessons]) => (
            <div className="module-group" key={name}>
              <h3>
                {name} <span>{lessons.length}</span>
              </h3>
              {lessons.map((i) => link(i, items.indexOf(i) + 1))}
            </div>
          ))
        ) : (
          <Empty>No lessons yet.</Empty>
        )}
      </section>
    );
    view = (
      <>
        <div className="course-heading">
          <a className="back-link" href={base}>
            <ChevronLeft size={17} /> All courses
          </a>
          <div>
            <h1>{course.title}</h1>
            {!selected && <p>{course.description}</p>}
          </div>
        </div>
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
                      <LectureUrlField />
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
        {lesson ? (
          <div className="course-workspace">
            <div className="learning-column">
              {lesson}
              {items.length > 1 && (
                <div className="lesson-navigation">
                  {lessonIndex > 0 ? (
                    <a href={itemHref(items[lessonIndex - 1])}>
                      <ChevronLeft size={18} />
                      <div>
                        <small>Previous</small>
                        <strong>{items[lessonIndex - 1].title}</strong>
                      </div>
                    </a>
                  ) : (
                    <span />
                  )}
                  {lessonIndex < items.length - 1 && (
                    <a
                      className="next-lesson"
                      href={itemHref(items[lessonIndex + 1])}
                    >
                      <div>
                        <small>Next</small>
                        <strong>{items[lessonIndex + 1].title}</strong>
                      </div>
                      <ChevronRight size={18} />
                    </a>
                  )}
                </div>
              )}
            </div>
            {curriculum}
          </div>
        ) : (
          <div className="course-overview-layout">
            <div className="course-intro">
              <Thumbnail
                itemId={items.find((i) => i.kind === "Lecture")?._id}
                title={items.find((i) => i.kind === "Lecture")?.title}
              />
              <div className="course-intro-actions">
                <div>
                  <strong>
                    {items.length} {items.length === 1 ? "item" : "items"} in
                    this course
                  </strong>
                  {!a && <p>{finished} completed</p>}
                </div>
                {items.length > 0 && (
                  <a
                    className="primary-link"
                    href={itemHref(
                      (!a && items.find((i) => !result(i)?.passed)) || items[0],
                    )}
                  >
                    <Play size={16} />
                    {a
                      ? "Open first lesson"
                      : finished > 0 && finished < items.length
                        ? "Continue learning"
                        : finished === 0
                          ? "Start learning"
                          : "Review course"}
                  </a>
                )}
              </div>
            </div>
            {curriculum}
          </div>
        )}
      </>
    );
  }
  if (tab === "Assessments")
    view = rows.some((i) => i.kind !== "Lecture") ? (
      rows.filter((i) => i.kind !== "Lecture").map((i) => link(i))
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
    <div className={a ? "shell admin-shell" : "shell student-shell"}>
      <aside>
        {brand}
        <nav>
          {Object.entries(menu).map(([key, Icon]) => (
            <a
              className={tab === key ? "active" : ""}
              aria-current={tab === key ? "page" : undefined}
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
      <main
        className={tab === "Courses" && selected ? "lesson-main" : undefined}
      >
        <header
          className={`portal-header${tab === "Courses" && selected ? " lesson-page-header" : ""}`}
        >
          <div className="header-title">
            <span>{a ? "Admin portal" : "Student portal"}</span>
            <h2>{tab}</h2>
          </div>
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
