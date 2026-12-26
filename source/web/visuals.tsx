import React from "react";
import { Problem, levels, date, show } from "./data";
const paths: Record<string, string> = {
  Dashboard: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  Problems: "m7 6-6 6 6 6m10-12 6 6-6 6M14 3l-4 18",
  Reviews: "M3 6h18v15H3zM7 3v6m10-6v6M3 11h18m-12 5 2 2 4-4",
  History: "M3 4v6h6M3 10a9 9 0 1 1 1 7m8-10v6l4 2",
  Analytics: "M4 20v-8m8 8V4m8 16V9",
  down: "m6 9 6 6 6-6",
  plus: "M5 12h14M12 5v14",
  close: "m6 6 12 12M6 18 18 6",
  Import: "M4 15v5h16v-5M12 16V3m-5 5 5-5 5 5",
  Export: "M4 15v5h16v-5M12 3v13m-5-5 5 5 5-5",
  solved: "M21 11a9 9 0 1 1-6-7M8 11l4 4L21 5",
  fire: "M12 2c0 7-6 6-4 12-2-1-3-3-3-4-5 15 17 16 15 3 0-4-4-9-8-11Z",
  cup: "M7 3h10v7a5 5 0 0 1-10 0zM7 5H3q0 7 5 7m9-7h4q0 7-5 7m-4 3v5m-4 1h8",
  arrow: "M4 12h16m-6-6 6 6-6 6",
  open: "M13 4h7v7m0-7L10 14M9 5H4v15h15v-5",
  clock: "M12 3a9 9 0 1 1 0 18 9 9 0 1 1 0-18m0 4v5l4 2",
  bell: "M4 17q2-3 2-8a6 6 0 0 1 12 0q0 5 2 8zM10 20q2 3 4 0",
  check: "m4 12 5 5L20 6",
  right: "m9 6 6 6-6 6",
};
export function I({ n, s = 18 }: { n: string; s?: number }) {
  return (
    <svg
      width={s}
      height={s}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={paths[n]} />
    </svg>
  );
}
export function Platform({ p }: { p: string }) {
  return (
    <svg viewBox="0 0 24 24" width="21" height="21" aria-label={p}>
      {p === "LeetCode" ? (
        <g fill="none" strokeWidth="3.2" strokeLinecap="round">
          <path stroke="#efa20a" d="M6 10q5-7 10-2l2 2M5 16l4 4q4 4 9-1" />
          <path stroke="#242931" d="M15 2 5 12q-2 3 1 5l2 2" />
          <path stroke="#9ca3af" d="M12 14h9" />
        </g>
      ) : p === "HackerRank" ? (
        <>
          <path fill="#17b862" d="m12 0 10 6v12l-10 6-10-6V6z" />
          <path stroke="white" strokeWidth="2.5" d="M9 6v12m6-12v12M9 12h6" />
        </>
      ) : p === "Codeforces" ? (
        <path strokeWidth="5" stroke="#f8bf25" d="M5 20V10M12 20V4M19 20V8" />
      ) : (
        <text y="18">#</text>
      )}
      {p === "Codeforces" && (
        <>
          <path stroke="#3786db" strokeWidth="5" d="M12 20V4" />
          <path stroke="#e44b50" strokeWidth="5" d="M19 20V8" />
        </>
      )}
    </svg>
  );
}
export const points = (p: Problem) =>
  [10, 20, 30][levels.indexOf(p.difficulty)];
export function Stats({ ps }: { ps: Problem[] }) {
  const streak = (i: number) => {
    let j = i;
    while (ps.some((p) => p.start === date(-j))) j++;
    return j - i;
  };
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {[
        "Problems solved",
        "Current streak",
        "Total points",
        "Reviews completed",
      ].map((label, i) => {
        const a = Array.from({ length: 15 }, (_, k) => {
          const d = date(k - 14),
            l = ps.filter((p) => p.start <= d);
          return [
            l.length,
            streak(14 - k),
            l.reduce((s, p) => s + points(p), 0),
            l.reduce(
              (s, p) => s + p.reviews.filter((r) => r && r <= d).length,
              0,
            ),
          ][i];
        });
        const line = a
          .map(
            (v, x) =>
              x * 6 +
              "," +
              (33 -
                (28 * (v - Math.min(...a))) /
                  (Math.max(...a) - Math.min(...a) || 1)),
          )
          .join(" ");
        return (
          <section key={label} className={"stat stat" + i}>
            <div className="flex items-center gap-2">
              <span>
                <I n={["solved", "fire", "cup", "Reviews"][i]} />
              </span>
              {label}
            </div>
            <div className="flex justify-between items-end">
              <strong>
                {a[14].toLocaleString("en-US")}
                {i === 1 && <small> days</small>}
              </strong>
              <svg viewBox="0 0 84 40" width="90" height="42">
                <defs>
                  <linearGradient id={"grad" + i} x2="0" y2="1">
                    <stop stopColor="currentColor" stopOpacity=".23" />
                    <stop offset="1" stopColor="currentColor" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <polygon
                  points={"0,40 " + line + " 84,40"}
                  fill={"url(#grad" + i + ")"}
                />
                <polyline
                  points={line}
                  fill="none"
                  stroke="currentColor"
                  strokeLinejoin="round"
                  strokeWidth="2"
                />
              </svg>
            </div>
          </section>
        );
      })}
    </div>
  );
}
const colors = ["#13b981", "#ffb329", "#f46770"];
export function Charts({ ps }: { ps: Problem[] }) {
  const [weeks, set] = React.useState(26);
  const count = levels.map((l) => ps.filter((p) => p.difficulty === l).length);
  const angle = (v: number) => (360 * v) / (ps.length || 1);
  const a = angle(count[0]),
    b = a + angle(count[1]);
  const from = -7 * (weeks - 1) - ((new Date().getDay() + 6) % 7);
  const hits: Record<string, number> = {};
  ps.forEach((p) =>
    p.attempts.forEach((t) => (hits[t.day] = (hits[t.day] || 0) + 1)),
  );
  const total = Object.keys(hits)
    .filter((d) => d >= date(from))
    .reduce((s, d) => s + hits[d], 0);
  return (
    <div className="split">
      <section>
        <div className="row">
          <h2>Submission activity</h2>
          <select
            aria-label="Activity range"
            value={weeks}
            onChange={(e) => set(+e.target.value)}
          >
            <option value="26">Last 6 months</option>
            <option value="13">Last 3 months</option>
          </select>
        </div>
        <div className="heat">
          <div className="week">
            {["", "Mon", "", "Wed", "", "Fri", "", ""].map((x, i) => (
              <div key={i}>{x}</div>
            ))}
          </div>
          {Array.from({ length: weeks }, (_, w) => {
            const start = from + w * 7;
            return (
              <div className="week" key={w}>
                <div>
                  {(+date(start).slice(-2) <= 7 ||
                    (w === 0 && +date(start).slice(-2) < 22)) &&
                  w < weeks - 1
                    ? show(date(start)).split(" ")[0]
                    : ""}
                </div>
                {Array.from({ length: 7 }, (_, i) => {
                  const d = date(start + i),
                    n = hits[d] || 0;
                  return (
                    <i
                      title={d + " · " + n + " submissions"}
                      key={i}
                      className={
                        start + i > 0 ? "invisible" : "g" + Math.min(4, n)
                      }
                    />
                  );
                })}
              </div>
            );
          })}
        </div>
        <div className="row text-xs text-slate-500">
          <span>
            <b>{total}</b> submissions
          </span>
          <div className="flex items-center gap-1">
            Less{" "}
            {[0, 1, 2, 3, 4].map((k) => (
              <i key={k} className={"g" + k} />
            ))}{" "}
            More
          </div>
        </div>
      </section>
      <section>
        <h2>Difficulty breakdown</h2>
        <div className="donuts">
          <div
            className="donut"
            style={{
              background: ps.length
                ? "conic-gradient(" +
                  colors[0] +
                  " " +
                  a +
                  "deg," +
                  colors[1] +
                  " " +
                  a +
                  "deg " +
                  b +
                  "deg," +
                  colors[2] +
                  " " +
                  b +
                  "deg)"
                : "#eee",
            }}
          >
            <div>
              <strong>{ps.length}</strong>Solved
            </div>
          </div>
          <div className="grow">
            {levels.map((l, i) => (
              <div key={l} className="legend">
                <i style={{ background: colors[i] }} />
                {l}
                <b>{count[i]}</b>
                <small>
                  {Math.round((count[i] * 100) / (ps.length || 1))}%
                </small>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
export function Trends({ ps }: { ps: Problem[] }) {
  const rows = Array.from({ length: 8 }, (_, i) =>
    levels.map(
      (l) =>
        ps.filter(
          (p) =>
            p.difficulty === l &&
            p.start >= date(-55 + 7 * i) &&
            p.start <= date(-49 + 7 * i),
        ).length,
    ),
  );
  const max = Math.max(1, ...rows.flat());
  return (
    <section>
      <h2>Weekly solves by difficulty</h2>
      {rows.map((r, i) => (
        <div className="flex items-center gap-3 my-4" key={i}>
          <b className="w-16">{show(date(-55 + i * 7))}</b>
          {r.map((n, j) => (
            <div className="flex-1" key={j}>
              {levels[j]} · {n}
              <div
                className="h-2 rounded"
                style={{ background: colors[j], width: (n * 100) / max + "%" }}
              />
            </div>
          ))}
        </div>
      ))}
    </section>
  );
}
