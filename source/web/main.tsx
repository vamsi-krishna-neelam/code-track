import React, { useState as state, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Problem,
  User,
  platforms,
  levels,
  blank,
  date,
  days,
  due,
  show,
  seed,
  validate,
} from "./data";
import { I, Platform, Charts, Stats, Trends } from "./visuals";
import "./style.css";

const standalone = location.protocol === "file:";
async function api(path: string, body?: unknown) {
  if (standalone)
    throw Error(
      "Accounts require the Spring Boot services. Use the project to sign in.",
    );
  const res = await fetch(
    "/api/" + path,
    body === undefined
      ? { cache: "no-store" }
      : {
          method: path === "book" ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        },
  );
  if (!res.ok)
    throw Error(
      res.status === 409
        ? path === "book"
          ? "Another tab changed your records. Reload before editing."
          : "Email already registered."
        : res.status === 401
          ? "Sign in again or check your credentials."
          : res.status === 400
            ? "Check your entries. Passwords must have 8 characters or more, up to 72 bytes."
            : "Service unavailable. Check both Spring Boot services.",
    );
  return res.status === 204 ? null : res.json();
}
const pages = ["Dashboard", "Problems", "Reviews", "Analytics", "History"];
const localKey = "codetrack-demo-1";
function App() {
  const [user, setUser] = state<User | null>(null),
    [ps, set] = state<Problem[]>([]),
    [page, go] = state("Dashboard"),
    [modal, open] = state(""),
    [msg, tell] = state(""),
    [draft, edit] = state(blank),
    [ready, load] = state(false),
    [members, setMembers] = state<User[]>([]);
  const [full, expand] = state(false);
  const [q, search] = state(""),
    [level, filter] = state(""),
    [site, select] = state(""),
    [result, choose] = state("Accepted"),
    [busy, working] = state(false);
  const rev = useRef(-1),
    file = useRef<HTMLInputElement>(null);
  function demo() {
    const old = localStorage.getItem(localKey);
    const list = old ? validate(JSON.parse(old)) : seed();
    localStorage.setItem(localKey, JSON.stringify(list));
    set(list);
    setUser(null);
    load(true);
  }
  async function connect(u: User) {
    const data = await api("book");
    if (u.id !== data.owner) throw Error("Account changed. Please reload.");
    rev.current = data.revision;
    set(validate(data.problems));
    setUser(u);
    load(true);
    go("Dashboard");
    open("");
  }
  useEffect(() => {
    if (standalone) demo();
    else
      api("auth")
        .then(connect)
        .catch(() => demo());
  }, []);
  useEffect(() => {
    if (!user || busy || modal) return;
    let active = true;
    const t = setInterval(async () => {
      try {
        const data = await api("book?since=" + rev.current);
        if (!active || !data) return;
        if (data.owner !== user.id) {
          location.reload();
          return;
        }
        if (data.revision > rev.current) {
          set(validate(data.problems));
          rev.current = data.revision;
        }
      } catch (e) {
        if (active) tell((e as Error).message);
      }
    }, 5000);
    return () => {
      active = false;
      clearInterval(t);
    };
  }, [user, busy, modal]);
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) open("");
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [busy]);
  async function run(fn: () => Promise<void>) {
    if (busy) return;
    working(true);
    tell("");
    try {
      await fn();
    } catch (e) {
      tell((e as Error).message);
    } finally {
      working(false);
    }
  }
  function save(list: Problem[]) {
    return run(async () => {
      validate(list);
      if (user)
        rev.current = await api("book", {
          owner: user.id,
          revision: rev.current,
          problems: list,
        });
      else localStorage.setItem(localKey, JSON.stringify(list));
      set(list);
      open("");
    });
  }
  function change(p: Problem) {
    return save([p, ...ps.filter((x) => x.id !== p.id)]);
  }
  function navigate(p: string) {
    go(p);
    open("");
    tell("");
    search("");
    filter("");
    select("");
    window.scrollTo(0, 0);
  }
  function form(p?: Problem) {
    edit(p || blank());
    choose("Accepted");
    tell("");
    open(p ? "Edit problem" : "Add problem");
  }
  const list = [...ps].sort((a, b) => b.start.localeCompare(a.start));
  const queue = list
    .flatMap((p) =>
      days
        .map((d, i) => ({ p, i, d, when: due(p, i) }))
        .filter((r) => !p.reviews[r.i]),
    )
    .sort((a, b) => a.when.localeCompare(b.when));
  const now = queue.filter((r) => r.when <= date());
  const dash = page === "Dashboard";
  function problems() {
    const rows = dash
      ? list.slice(0, 6)
      : list.filter(
          (p) =>
            (!level || level === p.difficulty) &&
            (!site || site === p.platform) &&
            (p.title + " " + p.pattern).toLowerCase().includes(q.toLowerCase()),
        );
    return (
      <section className="tableBox">
        <div className="row">
          <h2>
            {dash ? "Recent problems" : "All problems (" + rows.length + ")"}
          </h2>
          {dash && (
            <button className="link" onClick={() => navigate("Problems")}>
              View all <I n="arrow" s={16} />
            </button>
          )}
        </div>
        {!dash && (
          <div className="flex gap-2 flex-wrap px-5 pb-4">
            <input
              className="flex-1 min-w-40"
              placeholder="Search title or pattern"
              value={q}
              onChange={(e) => search(e.target.value)}
            />
            {[levels, platforms].map((a, i) => (
              <select
                key={i}
                value={i ? site : level}
                onChange={(e) => (i ? select : filter)(e.target.value)}
              >
                <option value="">All {i ? "platforms" : "difficulties"}</option>
                {a.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            ))}
            <button className="btn" onClick={() => expand(!full)}>
              {full ? "Compact view" : "All 15 fields"}
            </button>
          </div>
        )}
        <div className="overflow-auto">
          {full && !dash ? (
            <table className="sheet">
              <thead>
                <tr>
                  {[
                    "Problem link",
                    "Difficulty",
                    "Pattern",
                    "BFA (brute force approach)",
                    "Optimal solution",
                    "Trigger line",
                    "BFA complexity",
                    "Optimal complexity",
                    "Day 1 date",
                    ...days.map((d) => "Day " + d + " review"),
                    "Notes / mistakes",
                  ].map((h) => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <button onClick={() => form(p)}>
                        <Platform p={p.platform} />
                        {p.title}
                      </button>
                      <a
                        className="link"
                        href={p.link}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Open problem <I n="open" s={13} />
                      </a>
                    </td>
                    <td>
                      <span className={p.difficulty}>{p.difficulty}</span>
                    </td>
                    {[
                      p.pattern,
                      p.brute,
                      p.optimal,
                      p.trigger,
                      p.bfaCost,
                      p.optimalCost,
                      p.start,
                      ...p.reviews.map((r, i) =>
                        r ? "✓ " + r : "Due " + due(p, i),
                      ),
                      p.notes,
                    ].map((v, i) => (
                      <td key={i} onClick={() => form(p)}>
                        {v || "·"}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table>
              <thead>
                <tr>
                  {["Problem", "Difficulty", "Pattern", "Solved on", ""].map(
                    (k) => (
                      <th key={k}>{k}</th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {rows.map((p) => (
                  <tr key={p.id} onClick={() => form(p)}>
                    <td>
                      <button title={p.title}>
                        <Platform p={p.platform} />
                        <span className="truncate">{p.title}</span>
                      </button>
                    </td>
                    <td>
                      <span className={p.difficulty}>{p.difficulty}</span>
                    </td>
                    <td>{p.pattern || "None"}</td>
                    <td title={p.start}>{show(p.start)}</td>
                    <td>
                      <a
                        href={p.link}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={"Open " + p.title}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <I n="open" s={16} />
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        {!rows.length && (
          <p className="p-6">
            No matching problems. Add a solve or change your filters.
          </p>
        )}
      </section>
    );
  }
  function reviews(upcoming = false) {
    const rows = upcoming ? queue.filter((r) => r.when > date()) : now;
    return (
      <section className="tableBox">
        <div className="row">
          <h2>
            {upcoming ? "Upcoming reviews" : "Reviews due"}{" "}
            <em>{rows.length}</em>
          </h2>
          {dash && (
            <button className="link" onClick={() => navigate("Reviews")}>
              View all <I n="arrow" s={16} />
            </button>
          )}
        </div>
        {(dash ? rows.slice(0, 5) : rows).map(({ p, i, d, when }) => (
          <div className="review" key={p.id + d}>
            <button className="min-w-0" onClick={() => form(p)}>
              <Platform p={p.platform} />
              <div className="truncate text-left">
                {p.title}
                <small className="block">
                  Day {d} ·{" "}
                  {when === date()
                    ? "Today"
                    : show(when) + (when < date() ? " · Overdue" : "")}
                </small>
              </div>
            </button>
            {upcoming ? (
              <I n="clock" />
            ) : (
              <button
                className="mini"
                onClick={() => {
                  edit(p);
                  open("Review day " + d);
                }}
              >
                Review <I n="right" s={14} />
              </button>
            )}
          </div>
        ))}
        {!rows.length && (
          <p className="p-6">
            {upcoming ? "No reviews scheduled." : "You’re all caught up."}
          </p>
        )}
      </section>
    );
  }
  function field(k: keyof Problem, label: string, multi = false) {
    const attrs = {
      value: String(draft[k]),
      onChange: (
        e: React.ChangeEvent<
          HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
        >,
      ) => edit({ ...draft, [k]: e.target.value }),
    };
    return (
      <label>
        {label}
        {k === "difficulty" || k === "platform" ? (
          <select {...attrs}>
            {(k === "difficulty" ? levels : platforms).map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        ) : multi ? (
          <textarea rows={3} {...attrs} />
        ) : (
          <input
            required={["title", "link", "start"].includes(k)}
            type={k === "start" ? "date" : k === "link" ? "url" : "text"}
            max={k === "start" ? date() : undefined}
            {...attrs}
          />
        )}
      </label>
    );
  }
  const idx = days.indexOf(Number(modal.split(" ")[2]));
  function mark(i: number) {
    const reviews = [...draft.reviews];
    reviews[i] = reviews[i] ? "" : date();
    return { ...draft, reviews };
  }
  if (!ready) return <center className="p-12">Loading CodeTrack…</center>;
  return (
    <>
      <header>
        <div className="wrap">
          <button className="brand" onClick={() => navigate("Dashboard")}>
            <span>
              <I n="Problems" s={23} />
            </span>
            CodeTrack
          </button>
          <nav>
            {pages.map((p) => (
              <button
                key={p}
                className={page === p ? "active" : ""}
                onClick={() => navigate(p)}
              >
                <I n={p} />
                {p}
              </button>
            ))}
          </nav>
          <div className="flex gap-5 items-center">
            {!user && (
              <button
                className="link demo"
                onClick={() => open(standalone ? "Account" : "Sign in")}
              >
                {standalone ? "Demo" : "Sign in"}
              </button>
            )}
            <button
              className="relative"
              title="Due reviews"
              onClick={() => navigate("Reviews")}
            >
              <I n="bell" s={21} />
              {now.length > 0 && <u />}
            </button>
            <button aria-label="Account" onClick={() => open("Account")}>
              <span className="avatar">
                {(user?.name || "Vamsi Krishna")
                  .split(" ")
                  .slice(0, 2)
                  .map((x) => x[0])
                  .join("")
                  .toUpperCase()}
              </span>
              <I n="down" s={15} />
            </button>
          </div>
        </div>
      </header>
      <main className="wrap space-y-5">
        <div className="row heading">
          <div>
            <h1>{page}</h1>
            <p>
              {dash
                ? "Track your coding progress and stay consistent."
                : {
                    Problems:
                      "Select a problem to edit solutions or log another submission.",
                    Reviews: "Revisit each problem on days 1, 3, 7, 15 and 30.",
                    History: "Your logged submissions, newest first.",
                    Analytics:
                      "Each easy solve earns 10 points, medium 20 and hard 30.",
                  }[page]}
            </p>
          </div>
          <div className="flex gap-2 flex-wrap">
            <input
              hidden
              ref={file}
              type="file"
              accept=".json"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (!f) return;
                try {
                  const imported = validate(JSON.parse(await f.text()));
                  const fresh = imported.filter(
                    (p) =>
                      !ps.some(
                        (x) =>
                          x.id === p.id ||
                          (x.link === p.link && x.title === p.title),
                      ),
                  );
                  if (!fresh.length) tell("No new problems found.");
                  else if (
                    confirm(
                      "Add " +
                        fresh.length +
                        " problems? Existing entries will be kept.",
                    )
                  )
                    save([...fresh, ...ps]);
                } catch {
                  tell("Select a valid CodeTrack JSON export.");
                }
              }}
            />
            <button className="btn" onClick={() => file.current?.click()}>
              <I n="Import" />
              Import
            </button>
            <button
              className="btn"
              onClick={() => {
                const a = document.createElement("a");
                a.href = URL.createObjectURL(
                  new Blob([JSON.stringify(ps, null, 2)], {
                    type: "application/json",
                  }),
                );
                a.download = "codetrack-" + date() + ".json";
                a.click();
                setTimeout(() => URL.revokeObjectURL(a.href), 1000);
              }}
            >
              <I n="Export" />
              Export
            </button>
            <button className="btn primary" onClick={() => form()}>
              <I n="plus" />
              Add problem
            </button>
          </div>
        </div>
        {msg && !modal && (
          <button className="error" onClick={() => tell("")}>
            {msg} ×
          </button>
        )}
        {(dash || page === "Analytics") && (
          <>
            <Stats ps={ps} />
            <Charts ps={ps} />
          </>
        )}
        {dash && (
          <div className="split">
            {problems()}
            {reviews()}
          </div>
        )}
        {page === "Problems" && problems()}
        {page === "Reviews" && (
          <>
            {reviews()}
            {reviews(true)}
          </>
        )}
        {page === "Analytics" && <Trends ps={ps} />}
        {page === "History" && (
          <section>
            {!list.length && "No submissions yet."}
            {list
              .flatMap((p) => p.attempts.map((a) => ({ ...a, p })))
              .sort((a, b) => b.day.localeCompare(a.day))
              .map(({ day, result, p }, i) => (
                <div className="review" key={i}>
                  <button onClick={() => form(p)}>
                    <Platform p={p.platform} />
                    {p.title}
                  </button>
                  <span className={result === "Accepted" ? "Easy" : "Hard"}>
                    {result}
                  </span>
                  {day}
                </div>
              ))}
          </section>
        )}
        <footer>
          {user ? (
            user.email
          ) : standalone ? (
            "Local demo · Changes saved in this browser"
          ) : (
            <>
              Local demo ·{" "}
              <button className="link" onClick={() => open("Sign in")}>
                Sign in
              </button>{" "}
              to track your own problems
            </>
          )}
        </footer>
      </main>
      {modal && (
        <div
          className="shade"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !busy) open("");
          }}
        >
          <section
            role="dialog"
            aria-label={modal}
            className={"dialog " + (modal.endsWith("problem") ? "wide" : "")}
          >
            <div className="row mb-5">
              <h2>{modal}</h2>
              <button
                aria-label="Close"
                disabled={busy}
                onClick={() => {
                  open("");
                  tell("");
                }}
              >
                <I n="close" />
              </button>
            </div>
            {msg && <p className="error">{msg}</p>}
            <fieldset disabled={busy}>
              {modal === "Account" && (
                <div className="space-y-4">
                  {user ? (
                    <>
                      <h2>{user.name}</h2>
                      <p>
                        {user.email} · {user.admin ? "Administrator" : "Member"}
                      </p>
                      {user.admin && (
                        <button
                          className="btn"
                          onClick={() =>
                            run(async () => {
                              setMembers(await api("auth/members"));
                              open("Members");
                            })
                          }
                        >
                          View members
                        </button>
                      )}
                      <button
                        className="btn"
                        onClick={() =>
                          run(async () => {
                            await api("auth/logout", {});
                            demo();
                            navigate("Dashboard");
                          })
                        }
                      >
                        Sign out
                      </button>
                    </>
                  ) : (
                    <>
                      <p>
                        Sample workspace. Changes stay in this browser.{" "}
                        {standalone
                          ? "Run the full project for accounts."
                          : "Export your entries to import them into an account."}
                      </p>
                      {!standalone && (
                        <>
                          <button
                            className="btn primary"
                            onClick={() => open("Sign in")}
                          >
                            Sign in
                          </button>
                          <button
                            className="link"
                            onClick={() => open("Create account")}
                          >
                            Create account
                          </button>
                        </>
                      )}
                    </>
                  )}
                </div>
              )}
              {modal === "Members" &&
                members.map((m) => (
                  <p key={m.id}>
                    {m.name} · {m.email} · {m.admin ? "Admin" : "Member"}
                  </p>
                ))}
              {["Sign in", "Create account"].includes(modal) && (
                <form
                  className="space-y-4"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const data = Object.fromEntries(
                      new FormData(e.currentTarget),
                    );
                    run(async () =>
                      connect(
                        await api(
                          "auth/" +
                            (modal === "Sign in" ? "login" : "register"),
                          data,
                        ),
                      ),
                    );
                  }}
                >
                  {modal === "Create account" && (
                    <label>
                      Name
                      <input name="name" required maxLength={80} />
                    </label>
                  )}
                  <label>
                    Email
                    <input type="email" name="email" required />
                  </label>
                  <label>
                    Password
                    <input
                      type="password"
                      name="password"
                      required
                      minLength={8}
                      placeholder="At least 8 characters"
                    />
                  </label>
                  <button className="btn primary">{modal}</button>
                  <button
                    type="button"
                    className="link"
                    onClick={() => {
                      tell("");
                      open(modal === "Sign in" ? "Create account" : "Sign in");
                    }}
                  >
                    {modal === "Sign in" ? "Create account" : "Sign in"}
                  </button>
                </form>
              )}
              {idx >= 0 && (
                <div className="space-y-4">
                  <a
                    href={draft.link}
                    target="_blank"
                    rel="noreferrer"
                    className="link"
                  >
                    {draft.title} ↗
                  </a>
                  <p>
                    {draft.pattern} · {draft.difficulty}
                  </p>
                  <p>{draft.trigger}</p>
                  <details>
                    <summary>Show solutions and mistakes</summary>
                    <p className="whitespace-pre-wrap">
                      {[
                        draft.brute,
                        draft.bfaCost,
                        draft.optimal,
                        draft.optimalCost,
                        draft.notes,
                      ].join("\n")}
                    </p>
                  </details>
                  <button
                    className="btn primary"
                    onClick={() => change(mark(idx))}
                  >
                    Mark reviewed
                  </button>
                  <button className="link" onClick={() => form(draft)}>
                    Edit problem
                  </button>
                </div>
              )}
              {modal.endsWith("problem") && (
                <form
                  className="space-y-4"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const old = ps.find((x) => x.id === draft.id);
                    const attempts = [...draft.attempts];
                    if (old && old.start !== draft.start) {
                      const first = attempts.findIndex(
                        (a) => a.result === "Accepted" && a.day === old.start,
                      );
                      if (first >= 0)
                        attempts[first] = {
                          ...attempts[first],
                          day: draft.start,
                        };
                    }
                    if (
                      !attempts.some(
                        (a) => a.day === draft.start && a.result === "Accepted",
                      )
                    )
                      attempts.push({ day: draft.start, result: "Accepted" });
                    change({ ...draft, attempts });
                  }}
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {field("title", "Problem name *")}
                    {field("link", "Problem link *")}
                    {field("platform", "Platform")}
                    {field("difficulty", "Difficulty")}
                    {field("pattern", "Pattern")}
                    {field("start", "Day 1 date (solved) *")}
                    {field("brute", "Brute force approach (BFA)", true)}
                    {field("optimal", "Optimal solution", true)}
                    {field("bfaCost", "BFA complexity")}
                    {field("optimalCost", "Optimal complexity")}
                  </div>
                  {field("trigger", "Trigger line")}
                  {field("notes", "Notes / mistakes", true)}
                  <h3>Review schedule</h3>
                  <div className="flex gap-2 flex-wrap">
                    {days.map((d, i) => (
                      <button
                        key={d}
                        type="button"
                        className={"day " + (draft.reviews[i] ? "done" : "")}
                        disabled={
                          !draft.start ||
                          (!draft.reviews[i] && due(draft, i) > date())
                        }
                        onClick={() => edit(mark(i))}
                      >
                        Day {d}
                        {draft.reviews[i] ? " ✓" : ""}
                        <small>
                          {draft.start &&
                            show(draft.reviews[i] || due(draft, i))}
                        </small>
                      </button>
                    ))}
                  </div>
                  {modal === "Edit problem" && (
                    <div className="flex flex-wrap gap-2">
                      <select
                        aria-label="Submission result"
                        value={result}
                        onChange={(e) => choose(e.target.value)}
                      >
                        {[
                          "Accepted",
                          "Wrong answer",
                          "Time limit exceeded",
                        ].map((r) => (
                          <option key={r}>{r}</option>
                        ))}
                      </select>
                      <button
                        type="button"
                        className="btn"
                        onClick={() => {
                          edit({
                            ...draft,
                            attempts: [
                              { day: date(), result },
                              ...draft.attempts,
                            ],
                          });
                          tell("Submission added. Save changes to keep it.");
                        }}
                      >
                        Log submission ({draft.attempts.length})
                      </button>
                    </div>
                  )}
                  <div className="row">
                    {modal === "Edit problem" && (
                      <button
                        className="text-red-600"
                        type="button"
                        onClick={() =>
                          confirm("Delete this problem and its history?") &&
                          save(ps.filter((p) => p.id !== draft.id))
                        }
                      >
                        Delete
                      </button>
                    )}
                    <button className="btn primary ml-auto">
                      {modal === "Add problem"
                        ? "Save problem"
                        : "Save changes"}
                    </button>
                  </div>
                </form>
              )}
            </fieldset>
          </section>
        </div>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
