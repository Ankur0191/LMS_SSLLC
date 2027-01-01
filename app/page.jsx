import Link from "next/link";
import { visibleCatalog } from "../lib/catalog";
import { Submit } from "./feedback";
import {
  Bell,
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
import PortalShell from "./portal-shell";
import RecordList from "./record-list";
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
function Form({
  op,
  back = "/",
  children,
  label,
  values = {},
  inline,
  buttonAriaLabel,
}) {
  return (
    <form className={inline ? "inline" : ""} action={run.bind(null, op, back)}>
      {Object.entries(values).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      {children}
      <Submit op={op} label={buttonAriaLabel}>
        {label}
      </Submit>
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
        <div className="art" aria-hidden="true">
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
  const { courses, rows } = await visibleCatalog(a, active);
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
  const courseCards = courses.map((x) => {
    const content = rows.filter((y) => y.course === x._id);
    const lecture = content.find((y) => y.kind === "Lecture");
    const done = content.filter((y) => result(y)?.passed).length;
    const enrollment = active.find((g) => g.course === x._id);
    return (
      <Link
        prefetch={false}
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
      </Link>
    );
  });
  const link = (i, sequence) => {
    const isCurrent = selected?._id === i._id;
    const status = result(i);
    return (
      <Link
        prefetch={false}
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
      </Link>
    );
  };
  let view;
  if (tab === "Overview") {
    const news = await all(
      "announcements",
      {},
      { sort: { created: -1 }, limit: 10 },
    );
    const nextLesson = !a && rows.find((i) => !result(i)?.passed);
    const due =
      !a && rows.filter((i) => i.kind !== "Lecture" && !result(i)?.passed);
    const [reviews, requests] = a
      ? await Promise.all([
          d
            .collection("work")
            .countDocuments({ answer: { $exists: true }, passed: false }),
          d.collection("tickets").countDocuments({ reply: { $exists: false } }),
        ])
      : [0, 0];
    const stats = a
      ? {
          Students: students.length,
          Courses: courses.length,
          "Active enrollments": active.length,
        }
      : {
          Courses: courses.length,
          "Items completed": rows.filter((i) => result(i)?.passed).length,
          "Pending assessments": rows.filter(
            (i) => i.kind !== "Lecture" && !result(i)?.passed,
          ).length,
        };
    view = (
      <>
        <section className="welcome-row">
          <div>
            <small>
              {new Intl.DateTimeFormat("en-IN", {
                weekday: "long",
                day: "numeric",
                month: "long",
                timeZone: "Asia/Kolkata",
              }).format(new Date())}
            </small>
            <h1>Welcome, {u.name.split(" ")[0]}</h1>
            <p>
              {a
                ? reviews === 1
                  ? "1 assignment awaits review."
                  : reviews + " assignments awaiting review."
                : nextLesson
                  ? "Up next · " + nextLesson.title
                  : courses.length
                    ? "You’re up to date."
                    : "Your courses will appear here once enrolled."}
            </p>
            <div className="welcome-actions">
              {a ? (
                <>
                  <Link
                    prefetch={false}
                    className="primary-link"
                    href="/?tab=Courses"
                  >
                    <BookOpen size={17} /> Manage courses
                  </Link>
                  <Link
                    prefetch={false}
                    className="secondary-link"
                    href="/?tab=Students"
                  >
                    <Users size={17} /> Students
                  </Link>
                </>
              ) : nextLesson ? (
                <Link
                  prefetch={false}
                  className="primary-link"
                  href={itemHref(nextLesson)}
                >
                  <Play size={15} fill="currentColor" />{" "}
                  {results.length ? "Continue learning" : "Start learning"}
                </Link>
              ) : (
                <Link
                  prefetch={false}
                  className="primary-link"
                  href={courses.length ? "/?tab=Courses" : "/?tab=Support"}
                >
                  {courses.length ? "My courses" : "Contact support"}
                  <ChevronRight size={16} />
                </Link>
              )}
            </div>
          </div>
        </section>
        <div className="dashboard-stats">
          {Object.entries(stats).map(([k, v], index) => {
            const MetricIcon = (
              a
                ? [Users, BookOpen, ShieldCheck]
                : [BookOpen, CheckCircle2, ClipboardCheck]
            )[index];
            return (
              <Link
                prefetch={false}
                className="stat-card"
                key={k}
                href={
                  "/?tab=" +
                  (a
                    ? ["Students", "Courses", "Enrollments"]
                    : ["Courses", "Courses", "Assessments"])[index]
                }
              >
                <div className="stat-icon">
                  <MetricIcon size={20} />
                </div>
                <div>
                  <small>{k}</small>
                  <b>{v}</b>
                </div>
                <ChevronRight size={16} />
              </Link>
            );
          })}
        </div>
        <div className="home-layout">
          <section className="home-courses">
            <div className="section-heading">
              <h2>{a ? "Your courses" : "My courses"}</h2>
              {courses.length > 0 && (
                <Link prefetch={false} href="/?tab=Courses">
                  View all <ChevronRight size={15} />
                </Link>
              )}
            </div>
            {courses.length ? (
              <div className="grid">{courseCards.slice(0, 4)}</div>
            ) : (
              <Empty>
                {a ? (
                  <Link prefetch={false} href="/?tab=Courses">
                    Create your first course ↗
                  </Link>
                ) : (
                  "No active enrollments. Contact your administrator."
                )}
              </Empty>
            )}
          </section>
          <div className="home-rail">
            <section className="desk">
              <h2>{a ? "Needs attention" : "Assessments"}</h2>
              {a ? (
                <>
                  <Link prefetch={false} href="/?tab=Review">
                    <ClipboardCheck size={17} />
                    Assignment reviews<strong>{reviews}</strong>
                  </Link>
                  <Link prefetch={false} href="/?tab=Support">
                    <CircleHelp size={17} />
                    Unanswered requests<strong>{requests}</strong>
                  </Link>
                </>
              ) : due.length ? (
                <>
                  {due.slice(0, 3).map((i) => (
                    <Link prefetch={false} key={i._id} href={itemHref(i)}>
                      <ClipboardCheck size={17} />
                      <span>
                        {i.title}
                        <small>
                          {i.kind} · {title(i.course)}
                        </small>
                      </span>
                      <ChevronRight size={15} />
                    </Link>
                  ))}
                  <Link prefetch={false} href="/?tab=Assessments">
                    All assessments <ChevronRight size={15} />
                  </Link>
                </>
              ) : (
                <p>No pending assessments.</p>
              )}
            </section>
            <section className="desk announcements">
              <h2>
                <Bell size={17} />
                Announcements
              </h2>
              {a &&
                form(
                  "announce",
                  "Publish",
                  {},
                  area("text", "Message to all students"),
                )}
              {!news.length && !a && <p>No announcements yet.</p>}
              {news.map((n) => (
                <article key={String(n._id)}>
                  <small>{date(n.created)}</small>
                  <p>{n.text}</p>
                </article>
              ))}
            </section>
          </div>
        </div>
      </>
    );
  }
  if (tab === "Students")
    view = (
      <div className="management-layout">
        <section className="management-form">
          <div className="management-form-heading">
            <span className="stat-icon">
              <Users size={20} />
            </span>
            <div>
              <h2>Add a student</h2>
              <p>Create an account, then grant course access.</p>
            </div>
          </div>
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
        </section>
        <RecordList
          heading="Student directory"
          items={students.map((s) => ({
            id: s._id,
            search: [s.name, s.email, s.active ? "active" : "suspended"].join(
              " ",
            ),
            content: (
              <article className="record-card">
                <div className="record-card-heading">
                  <div>
                    <h3>{s.name}</h3>
                    <p>{s.email}</p>
                  </div>
                  <span
                    className={
                      "status-chip " +
                      (s.active ? "status-success" : "status-muted")
                    }
                  >
                    {s.active ? "Active" : "Suspended"}
                  </span>
                </div>
                <p className="record-meta">
                  {s.until > new Date() ? "Signed in" : "Signed out"}
                </p>
                <div className="record-actions">
                  {form(
                    s.active ? "disable" : "enable",
                    s.active ? "Suspend" : "Activate",
                    { student: s._id },
                  )}
                  {form("kick", "Force logout", { student: s._id })}
                </div>
                <details className="record-details">
                  <summary>
                    Reset password <ChevronDown size={15} />
                  </summary>
                  {form(
                    "reset",
                    "Reset and sign out",
                    { student: s._id },
                    pass,
                  )}
                </details>
              </article>
            ),
          }))}
          placeholder="Search students by name or email"
          empty="No student accounts yet."
        />
      </div>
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
        <RecordList
          heading={a ? "Course library" : "Available courses"}
          items={courses.map((x, index) => ({
            id: x._id,
            search: x.title + " " + x.description,
            content: courseCards[index],
          }))}
          placeholder="Search courses"
          empty={
            a
              ? "No courses yet. Create a course to get started."
              : "No active enrollments. Contact your administrator."
          }
          layout="grid"
        />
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
          <Link prefetch={false} className="back-link" href={base}>
            <ChevronLeft size={17} /> All courses
          </Link>
          <div>
            <h1>{course.title}</h1>
            {!selected && <p>{course.description}</p>}
          </div>
        </div>
        {a && (
          <section className="course-builder">
            <div className="section-heading">
              <div>
                <h2>Course builder</h2>
                <p>Add lectures, assignments and exams to this course.</p>
              </div>
            </div>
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
          </section>
        )}
        {lesson ? (
          <div className="course-workspace">
            <div className="learning-column">
              {lesson}
              {items.length > 1 && (
                <div className="lesson-navigation">
                  {lessonIndex > 0 ? (
                    <Link
                      prefetch={false}
                      href={itemHref(items[lessonIndex - 1])}
                    >
                      <ChevronLeft size={18} />
                      <div>
                        <small>Previous</small>
                        <strong>{items[lessonIndex - 1].title}</strong>
                      </div>
                    </Link>
                  ) : (
                    <span />
                  )}
                  {lessonIndex < items.length - 1 && (
                    <Link
                      prefetch={false}
                      className="next-lesson"
                      href={itemHref(items[lessonIndex + 1])}
                    >
                      <div>
                        <small>Next</small>
                        <strong>{items[lessonIndex + 1].title}</strong>
                      </div>
                      <ChevronRight size={18} />
                    </Link>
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
                  <Link
                    prefetch={false}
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
                  </Link>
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
    view = (
      <RecordList
        heading="Assignments and exams"
        placeholder="Search assessments"
        empty="No assessments yet."
        items={rows
          .filter((i) => i.kind !== "Lecture")
          .map((i) => ({
            id: i._id,
            search: [i.title, title(i.course), i.kind].join(" "),
            content: link(i),
          }))}
      />
    );
  if (tab === "Enrollments")
    view = (
      <div className="management-layout">
        <section className="management-form">
          <div className="management-form-heading">
            <span className="stat-icon">
              <ShieldCheck size={20} />
            </span>
            <div>
              <h2>Course access</h2>
              <p>Choose a student, course and expiration date.</p>
            </div>
          </div>
          {form(
            "grant",
            "Grant or extend access",
            {},
            <>
              {pair}
              {field("day", "Access through (IST)", "date")}
            </>,
          )}
        </section>
        <RecordList
          heading="Enrollments"
          placeholder="Search student, course or status"
          empty="No enrollments yet."
          items={grants.map((g) => {
            const list = rows.filter((i) => i.course === g.course);
            const res = results.filter((r) => r.student === g.student);
            const v = { student: g.student, course: g.course };
            const status = allowed(g)
              ? "Active"
              : g.revoked
                ? "Revoked"
                : "Expired";
            const done = list.filter((i) =>
              res.some((r) => r.item === i._id && r.passed),
            ).length;
            return {
              id: String(g._id),
              search: [person(g.student), title(g.course), status].join(" "),
              content: (
                <article className="record-card">
                  <div className="record-card-heading">
                    <div>
                      <h3>{person(g.student)}</h3>
                      <p>{title(g.course)}</p>
                    </div>
                    <span
                      className={
                        "status-chip " +
                        (allowed(g) ? "status-success" : "status-muted")
                      }
                    >
                      {status}
                    </span>
                  </div>
                  <div className="record-meta">
                    Access through {date(g.expires)}
                  </div>
                  <div className="progress-block">
                    <div>
                      <span>Course progress</span>
                      <b>
                        {done}/{list.length}
                      </b>
                    </div>
                    <progress
                      aria-label="Course progress"
                      max={list.length || 1}
                      value={done}
                    />
                  </div>
                  <div className="record-actions">
                    {allowed(g) && form("revoke", "Revoke access", v)}
                    {allowed(g) &&
                      complete(list, res) &&
                      form("issue", "Issue certificate", v)}
                  </div>
                </article>
              ),
            };
          })}
        />
      </div>
    );
  if (tab === "Payments") {
    const pay = await all("payments", {}, { sort: { created: -1 } });
    const total = pay.reduce((s, x) => s + Math.round(x.amount * 100), 0) / 100;
    view = (
      <>
        <article className="revenue-summary">
          <span className="stat-icon">
            <Wallet size={22} />
          </span>
          <div>
            <small>Total offline payments</small>
            <h2>
              {total.toLocaleString("en-IN", {
                style: "currency",
                currency: "INR",
              })}
            </h2>
            <p>
              {pay.length} recorded {pay.length === 1 ? "payment" : "payments"}
            </p>
          </div>
        </article>
        <div className="management-layout">
          <section className="management-form">
            <div className="management-form-heading">
              <span className="stat-icon">
                <Wallet size={20} />
              </span>
              <div>
                <h2>Record a payment</h2>
                <p>Log an offline payment and its receipt reference.</p>
              </div>
            </div>
            {form(
              "payment",
              "Record offline payment",
              {},
              <>
                {pair}
                {field("amount", "Amount (₹)", "number", {
                  min: 0.01,
                  step: 0.01,
                })}
                {field("reference", "Receipt reference")}
              </>,
            )}
          </section>
          <RecordList
            heading="Payment history"
            placeholder="Search student, course or receipt"
            empty="No payments recorded yet."
            items={pay.map((x) => ({
              id: String(x._id),
              search: [person(x.student), title(x.course), x.reference].join(
                " ",
              ),
              content: (
                <article className="record-card">
                  <div className="record-card-heading">
                    <div>
                      <h3>{person(x.student)}</h3>
                      <p>{title(x.course)}</p>
                    </div>
                    <strong className="record-amount">
                      {x.amount.toLocaleString("en-IN", {
                        style: "currency",
                        currency: "INR",
                      })}
                    </strong>
                  </div>
                  <p className="record-meta">
                    {x.reference} · {date(x.created)}
                  </p>
                </article>
              ),
            }))}
          />
        </div>
      </>
    );
  }
  if (tab === "Review") {
    const pending = await all("work", {
      answer: { $exists: true },
      passed: false,
    });
    view = (
      <RecordList
        heading="Assignments awaiting review"
        placeholder="Search student or assignment"
        empty="No assignments awaiting review."
        items={pending.map((x) => ({
          id: x._id,
          search: [
            person(x.student),
            rows.find((i) => i._id === x.item)?.title,
          ].join(" "),
          content: (
            <article className="record-card">
              <div className="record-card-heading">
                <div>
                  <h3>{person(x.student)}</h3>
                  <p>{rows.find((i) => i._id === x.item)?.title}</p>
                </div>
                <span className="status-chip status-muted">Pending review</span>
              </div>
              <div className="submission-answer">
                <small>Submitted answer</small>
                <p>{x.answer}</p>
              </div>
              {form(
                "grade",
                "Save review",
                { work: x._id, created: x.created.toISOString() },
                <>
                  {area("feedback", "Feedback", { defaultValue: x.feedback })}
                  <label>
                    Review outcome
                    <select name="result">
                      <option value="pass">Pass</option>
                      <option value="retry">Request revision</option>
                    </select>
                  </label>
                </>,
              )}
            </article>
          ),
        }))}
      />
    );
  }
  if (tab === "Activity") {
    const events = await all(
      "events",
      {},
      { sort: { created: -1 }, limit: 100 },
    );
    view = (
      <RecordList
        heading="Recent activity"
        placeholder="Search activity or user"
        empty="No activity recorded yet."
        items={events.map((e) => ({
          id: String(e._id),
          search: [person(e.actor) || "Administrator", e.op, e.subject].join(
            " ",
          ),
          content: (
            <article className="record-card">
              <div className="record-card-heading">
                <div>
                  <h3>{person(e.actor) || "Administrator"}</h3>
                  <p>{e.op}</p>
                </div>
                <span className="record-meta">
                  {e.created.toLocaleString("en-IN", {
                    timeZone: "Asia/Kolkata",
                  })}{" "}
                  IST
                </span>
              </div>
              {e.subject && <p className="record-meta">{e.subject}</p>}
            </article>
          ),
        }))}
      />
    );
  }
  if (tab === "Support") {
    const tickets = await all("tickets", own, { sort: { created: -1 } });
    const supportList = (
      <RecordList
        heading={a ? "Support requests" : "My support requests"}
        placeholder="Search support requests"
        empty="No support requests yet."
        items={tickets.map((t) => ({
          id: t._id,
          search: [person(t.student), t.text, t.reply].join(" "),
          content: (
            <article className="record-card">
              <div className="record-card-heading">
                <div>
                  <h3>{a ? person(t.student) : "Support request"}</h3>
                  <p>{date(t.created)}</p>
                </div>
                <span
                  className={
                    "status-chip " +
                    (t.reply ? "status-success" : "status-muted")
                  }
                >
                  {t.reply ? "Replied" : "Awaiting reply"}
                </span>
              </div>
              <p>{t.text}</p>
              {t.reply ? (
                <div className="submission-answer">
                  <small>Response</small>
                  <p>{t.reply}</p>
                </div>
              ) : a ? (
                form(
                  "reply",
                  "Reply",
                  { ticket: t._id },
                  area("reply", "Response"),
                )
              ) : null}
            </article>
          ),
        }))}
      />
    );
    view = a ? (
      supportList
    ) : (
      <div className="management-layout">
        <section className="management-form">
          <div className="management-form-heading">
            <span className="stat-icon">
              <CircleHelp size={20} />
            </span>
            <div>
              <h2>Contact support</h2>
              <p>Send a message to your administrator.</p>
            </div>
          </div>
          {form("ticket", "Send request", {}, area("text", "How can we help?"))}
        </section>
        {supportList}
      </div>
    );
  }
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
        <Link
          prefetch={false}
          className="line"
          key={x._id}
          href={"/verify/" + x._id}
        >
          <Award />
          {x.name} · {x.title}
          <span>View certificate ↗</span>
        </Link>
      ))
    ) : (
      <Empty>No certificates issued yet.</Empty>
    );
  }
  return (
    <PortalShell
      key={tab}
      admin={a}
      tab={tab}
      name={u.name}
      lessonPage={tab === "Courses" && Boolean(selected)}
      signOut={
        <Form
          op="logout"
          buttonAriaLabel="Sign out"
          label={
            <>
              <LogOut size={17} aria-hidden="true" />
              <span>Sign out</span>
            </>
          }
          inline
        />
      }
    >
      {notice}
      {view}
    </PortalShell>
  );
}
