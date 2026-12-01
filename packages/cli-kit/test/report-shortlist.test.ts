import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, expect, test } from "vitest";
import { shortlistLimit, shortlistNotice } from "@code-health/report/shortlist";
import { attachShortlist, candidatesDocument, readShortlist, shortlistPool, shortlistProblems, type PoolSpec } from "../src/report-shortlist.ts";
import type { CommandContext } from "../src/run-cli.ts";

const dir = mkdtempSync(join(tmpdir(), "shortlist-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

const spec: PoolSpec<{ path: string; score: number }> = {
  id: "files",
  title: "Files with a judgement",
  order: "score, highest first",
  command: "tool files --limit all",
  max: 2,
  task: "Keep the files that matter.",
  ref: (f) => f.path,
  label: (f) => f.path,
  values: (f) => ({ score: f.score }),
};
const ranked = ["a", "b", "c", "d"].map((path, i) => ({ path, score: 10 - i }));
const context = (values: Record<string, unknown> = {}) => ({ values }) as unknown as CommandContext;

test("without a shortlist the list is the metric's first few, marked as not reviewed", () => {
  const { chosen, pool } = shortlistPool(context(), spec, ranked);
  expect(chosen.map((f) => f.path)).toEqual(["a", "b"]);
  expect(pool).toMatchObject({ reviewed: false, chosen: ["a", "b"] });
  expect(pool.candidates).toHaveLength(4);
  expect(shortlistNotice(pool)).toMatchObject({ level: "warning", text: expect.stringContaining("Not reviewed: these are the first 2 of 4") });
  expect(shortlistLimit(pool)).toContain("not reviewed");
});

test("a reviewed shortlist is the agent's refs, in its order, and the page says so", () => {
  const file = join(dir, "s.json");
  writeFileSync(file, JSON.stringify({ pools: { files: ["d", "b"] } }));
  const choice = readShortlist(file, dir)!;
  const ctx = context();
  attachShortlist(ctx, choice);
  // A build that spreads its context still finds the shortlist.
  const { chosen, pool } = shortlistPool({ ...ctx, positionals: [] }, spec, ranked);
  expect(chosen.map((f) => f.path)).toEqual(["d", "b"]);
  expect(pool.reviewed).toBe(true);
  expect(shortlistProblems([pool], choice)).toEqual([]);
  expect(shortlistNotice(pool)).toMatchObject({ level: "notice", text: expect.stringContaining("Shortlisted after a review of all 4 candidates") });
});

test("every problem with a shortlist is named", () => {
  const { pool } = shortlistPool(context(), spec, ranked);
  const problems = shortlistProblems([pool], { kind: "reviewed", pools: { files: ["a", "zz", "a"], other: [] } });
  expect(problems).toEqual([
    'the shortlist names pool "other", and this report\'s pools are files',
    'pool "files" takes at most 2 refs and the shortlist gives 3',
    'pool "files" has no candidate "zz"; use refs exactly as --candidates prints them',
    'pool "files" lists "a" more than once',
  ]);
  expect(shortlistProblems([pool], { kind: "reviewed", pools: {} })).toEqual([expect.stringContaining('no entry for pool "files"')]);
  expect(shortlistProblems([pool], { kind: "metric" })).toEqual([]);
});

test("a pool that fits on the page needs no choice, and --candidates leaves it out", () => {
  const { pool } = shortlistPool(context(), { ...spec, max: 10 }, ranked);
  expect(shortlistProblems([pool], { kind: "reviewed", pools: {} })).toEqual([]);
  expect(shortlistNotice(pool).type === "notice" && shortlistNotice(pool)).toMatchObject({ text: "All 4 candidates have a judgement, so nothing was left out to choose them." });
  expect(candidatesDocument("k", "h", [pool]).pools).toEqual([]);
});

test("--judged sets how many items a list holds", () => {
  const { chosen, pool } = shortlistPool(context({ judged: "3" }), spec, ranked);
  expect(chosen).toHaveLength(3);
  expect(pool.max).toBe(3);
});

test("--candidates prints every candidate with its rank and facts", () => {
  const { pool } = shortlistPool(context(), spec, ranked);
  const document = candidatesDocument("k", "h", [pool]) as { pools: { total: number; candidates: unknown[] }[] };
  expect(document.pools[0]).toMatchObject({ total: 4 });
  expect(document.pools[0]!.candidates[3]).toEqual({ rank: 4, ref: "d", label: "d", score: 7 });
});

test("an unreadable or malformed shortlist file is refused", () => {
  expect(() => readShortlist(join(dir, "missing.json"), dir)).toThrow("cannot read the shortlist file");
  const file = join(dir, "bad.json");
  writeFileSync(file, JSON.stringify({ files: ["a"] }));
  expect(() => readShortlist(file, dir)).toThrow('must be { "pools"');
  expect(readShortlist("metric", dir)).toEqual({ kind: "metric" });
  expect(readShortlist(undefined, dir)).toBeUndefined();
});
