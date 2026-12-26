export const platforms = ["LeetCode", "HackerRank", "Codeforces", "Other"];
export const levels = ["Easy", "Medium", "Hard"];
export const days = [1, 3, 7, 15, 30];
export function date(offset = 0, base = new Date()) {
  const d = new Date(base);
  d.setDate(d.getDate() + offset);
  return new Date(+d - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}
export const show = (s: string) =>
  new Date(s + "T12:00").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
export const due = (p: Problem, i: number) =>
  date(days[i] - 1, new Date(p.start + "T12:00"));
export const blank = () => ({
  id: crypto.randomUUID(),
  title: "",
  link: "",
  difficulty: "Easy",
  platform: "LeetCode",
  pattern: "",
  brute: "",
  optimal: "",
  trigger: "",
  bfaCost: "",
  optimalCost: "",
  notes: "",
  start: date(),
  reviews: days.map(() => ""),
  attempts: [] as { day: string; result: string }[],
});
export type Problem = ReturnType<typeof blank>;
export type User = { id: number; name: string; email: string; admin: boolean };
export function validate(input: unknown): Problem[] {
  if (!Array.isArray(input)) throw Error("Choose a CodeTrack JSON export.");
  const validDate = (s: string) =>
    typeof s === "string" &&
    /^\d{4}-\d\d-\d\d$/.test(s) &&
    date(0, new Date(s + "T12:00")) === s &&
    s <= date();
  const ids = new Set<string>();
  for (const p of input) {
    if (
      !p ||
      Object.entries(blank()).some(
        ([k, v]) => typeof v === "string" && typeof p[k] !== "string",
      ) ||
      !p.id ||
      ids.has(p.id) ||
      !p.title.trim() ||
      !/^https?:\/\/[^\s]+$/i.test(p.link) ||
      !URL.canParse(p.link) ||
      !levels.includes(p.difficulty) ||
      !platforms.includes(p.platform) ||
      !validDate(p.start) ||
      !Array.isArray(p.reviews) ||
      p.reviews.length !== 5 ||
      p.reviews.some((s: string) => s !== "" && !validDate(s)) ||
      !Array.isArray(p.attempts) ||
      !p.attempts.some(
        (a: any) => a.result === "Accepted" && a.day === p.start,
      ) ||
      p.attempts.some(
        (a: any) =>
          !validDate(a.day) ||
          !["Accepted", "Wrong answer", "Time limit exceeded"].includes(
            a.result,
          ),
      )
    )
      throw Error(
        "Invalid record. Check the problem URL, dates and submission data.",
      );
    ids.add(p.id);
  }
  return input;
}
const samples = [
  ["Two Sum", "Easy", "Hash Map", "two-sum"],
  [
    "Longest Substring Without Repeating Characters",
    "Medium",
    "Sliding Window",
    "longest-substring-without-repeating-characters",
  ],
  [
    "Watermelon",
    "Easy",
    "Math",
    "https://codeforces.com/problemset/problem/4/A",
  ],
  ["Merge Intervals", "Medium", "Intervals", "merge-intervals"],
  [
    "Array Manipulation",
    "Hard",
    "Prefix Sum",
    "https://www.hackerrank.com/challenges/crush/problem",
  ],
  ["Valid Parentheses", "Easy", "Stack", "valid-parentheses"],
  [
    "Container With Most Water",
    "Medium",
    "Two Pointers",
    "container-with-most-water",
  ],
  ["Trapping Rain Water", "Hard", "Two Pointers", "trapping-rain-water"],
  ["Binary Search", "Easy", "Binary Search", "binary-search"],
  ["Group Anagrams", "Medium", "Hash Map", "group-anagrams"],
  ["Reverse Linked List", "Easy", "Linked List", "reverse-linked-list"],
  ["Maximum Subarray", "Medium", "Dynamic Programming", "maximum-subarray"],
  ["3Sum", "Medium", "Two Pointers", "3sum"],
  ["Climbing Stairs", "Easy", "Dynamic Programming", "climbing-stairs"],
  ["Daily Temperatures", "Medium", "Stack", "daily-temperatures"],
  ["Min Stack", "Medium", "Stack", "min-stack"],
  [
    "Search in Rotated Sorted Array",
    "Medium",
    "Binary Search",
    "search-in-rotated-sorted-array",
  ],
  [
    "Median of Two Sorted Arrays",
    "Hard",
    "Binary Search",
    "median-of-two-sorted-arrays",
  ],
];
export function seed() {
  let n = 842;
  const rand = () => (n = (n * 16807) % 2147483647) / 2147483647;
  const list = samples.map(([title, difficulty, pattern, url], i) => {
    const start = date(
      -[0, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 14, 18, 23, 26, 29][i],
    );
    return {
      ...blank(),
      title,
      difficulty,
      pattern,
      platform: url.includes("codeforces")
        ? platforms[2]
        : url.includes("hackerrank")
          ? platforms[1]
          : platforms[0],
      link: url.startsWith("https")
        ? url
        : "https://leetcode.com/problems/" + url + "/",
      start,
      attempts: [{ day: start, result: "Accepted" }],
    };
  });
  for (let i = 1; i <= 87; i++) {
    const difficulty = levels[i % 7 === 0 ? 2 : i % 5 < 2 ? 0 : 1];
    const start = date(-30 - Math.floor(rand() * 149));
    list.push({
      ...blank(),
      title: "Practice exercise " + i,
      link: "https://leetcode.com/problemset/",
      difficulty,
      pattern: ["Arrays", "Graphs", "Sorting", "Trees"][i % 4],
      start,
      attempts: [{ day: start, result: "Accepted" }],
    });
  }
  list.forEach((p, i) => {
    p.reviews = days.map((_, j) =>
      due(p, j) < date() || (i === 0 && j === 0) ? due(p, j) : "",
    );
    for (let j = 0; j < 5; j++) {
      const day = date(Math.floor(rand() * 10), new Date(p.start + "T12:00"));
      if (day <= date() && rand() > 0.3)
        p.attempts.push({
          day,
          result: rand() < 0.5 ? "Accepted" : "Wrong answer",
        });
    }
  });
  Object.assign(list[0], {
    brute: "Check all pairs.",
    optimal: "Store each number and index in a hash map.",
    trigger: "Look for target minus the current number.",
    bfaCost: "O(n²) time, O(1) space",
    optimalCost: "O(n) time, O(n) space",
    notes: "Check for the complement before inserting.",
  });
  return list;
}
