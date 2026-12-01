import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { Cell } from "@code-health/report/components/ranked-table";
import { needsShortlist, type Pool } from "@code-health/report/shortlist";
import { usageError } from "./errors.ts";
import type { CommandContext } from "./run-cli.ts";

/**
 * What `--shortlist` passed: the refs the agent chose for each pool, after reviewing every candidate, or "metric"
 * to take each pool's first few by its metric and say so on the page. Undefined when no shortlist was passed, as
 * for `--candidates` and a draft.
 */
export type ShortlistChoice = { kind: "reviewed"; pools: Record<string, string[]> } | { kind: "metric" };

const choices = new WeakMap<object, ShortlistChoice>();

/** Reads `--shortlist FILE` (or `--shortlist metric`). The file is `{ "pools": { "<pool id>": ["<ref>", ...] } }`. */
export function readShortlist(value: unknown, cwd: string): ShortlistChoice | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== "string" || value === "") throw usageError("--shortlist needs a file, or metric");
  if (value === "metric") return { kind: "metric" };
  let document: unknown;
  try {
    document = JSON.parse(readFileSync(resolve(cwd, value), "utf8"));
  } catch (error) {
    throw usageError(`cannot read the shortlist file ${value}: ${error instanceof Error ? error.message : String(error)}`);
  }
  const pools = (document as { pools?: unknown } | null)?.pools;
  if (pools === null || typeof pools !== "object" || Array.isArray(pools)) {
    throw usageError(`the shortlist file ${value} must be { "pools": { "<pool id>": ["<ref>", ...] } }`);
  }
  const out: Record<string, string[]> = {};
  for (const [id, refs] of Object.entries(pools as Record<string, unknown>)) {
    if (!Array.isArray(refs) || !refs.every((ref) => typeof ref === "string")) throw usageError(`shortlist pool "${id}" must be a list of refs`);
    out[id] = refs as string[];
  }
  return { kind: "reviewed", pools: out };
}

/** Attaches the shortlist to the context a report's build runs with. */
export function attachShortlist(context: CommandContext, choice: ShortlistChoice | undefined): void {
  if (choice === undefined) return;
  // Keyed by the context and by its values, so a build that spreads its context into a new one still finds it.
  choices.set(context, choice);
  choices.set(context.values, choice);
}

/** What a report says about one judged list. */
export interface PoolSpec<T> {
  id: string;
  title: string;
  order: string;
  command: string;
  max: number;
  task: string;
  ref(item: T): string;
  label(item: T): string;
  values(item: T): Record<string, Cell>;
}

/**
 * The candidates a judged list shows, and its pool for the build's `pools`. `ranked` is every candidate in the
 * metric order. With a reviewed shortlist the list is the refs the agent chose, in its order (a ref that is not a
 * candidate is left out here and refused by the kit, which names it); otherwise it is the first `max` by the metric,
 * marked as not reviewed.
 */
export function shortlistPool<T>(context: CommandContext, spec: PoolSpec<T>, ranked: readonly T[]): { chosen: T[]; pool: Pool } {
  const choice = choices.get(context) ?? choices.get(context.values);
  const judged = context.values.judged;
  if (typeof judged === "string" && /^[1-9][0-9]*$/.test(judged)) spec = { ...spec, max: Number(judged) };
  const byRef = new Map(ranked.map((item) => [spec.ref(item), item]));
  const reviewed = choice?.kind === "reviewed";
  const chosen = reviewed ? [...new Set(choice.pools[spec.id] ?? [])].flatMap((ref) => byRef.get(ref) ?? []).slice(0, spec.max) : ranked.slice(0, spec.max);
  const pool: Pool = {
    id: spec.id,
    title: spec.title,
    order: spec.order,
    command: spec.command,
    max: spec.max,
    task: spec.task,
    candidates: ranked.map((item) => ({ ref: spec.ref(item), label: spec.label(item), values: spec.values(item) })),
    chosen: chosen.map(spec.ref),
    reviewed,
  };
  return { chosen, pool };
}

/** Every problem with a shortlist against the pools a build offers, one sentence each. Empty when it is usable. */
export function shortlistProblems(pools: readonly Pool[], choice: ShortlistChoice): string[] {
  if (choice.kind === "metric") return [];
  const problems: string[] = [];
  const ids = new Set(pools.map((p) => p.id));
  for (const id of Object.keys(choice.pools)) if (!ids.has(id)) problems.push(`the shortlist names pool "${id}", and this report's pools are ${[...ids].join(", ") || "none"}`);
  for (const pool of pools) {
    const refs = choice.pools[pool.id];
    // A pool the page shows whole needs no choice; one that has more candidates than it shows does.
    if (refs === undefined && pool.candidates.length <= pool.max) continue;
    if (refs === undefined) {
      problems.push(`the shortlist has no entry for pool "${pool.id}"; give the refs you chose, or [] when none is worth a judgement`);
      continue;
    }
    if (refs.length > pool.max) problems.push(`pool "${pool.id}" takes at most ${pool.max} refs and the shortlist gives ${refs.length}`);
    const known = new Set(pool.candidates.map((c) => c.ref));
    const unknown = refs.filter((ref) => !known.has(ref));
    if (unknown.length > 0) problems.push(`pool "${pool.id}" has no candidate ${unknown.map((ref) => JSON.stringify(ref)).join(", ")}; use refs exactly as --candidates prints them`);
    const repeated = [...new Set(refs.filter((ref, i) => refs.indexOf(ref) !== i))];
    if (repeated.length > 0) problems.push(`pool "${pool.id}" lists ${repeated.map((ref) => JSON.stringify(ref)).join(", ")} more than once`);
  }
  return problems;
}

/** The document `--candidates` prints: every pool with every candidate, in the metric order, and what to do next. */
export function candidatesDocument(kind: string, head: string, pools: readonly Pool[]): Record<string, unknown> {
  const choosing = pools.filter(needsShortlist);
  return {
    report: kind,
    head,
    pools: choosing.map((pool) => ({
      id: pool.id,
      title: pool.title,
      max: pool.max,
      task: pool.task,
      order: pool.order,
      command: pool.command,
      total: pool.candidates.length,
      candidates: pool.candidates.map((c, i) => ({ rank: i + 1, ref: c.ref, label: c.label, ...c.values })),
    })),
    instructions:
      choosing.length === 0
        ? "Every judged list of this report shows all its candidates, so there is nothing to choose: run --slots without --shortlist."
        : 'The candidates are in metric order, which is where to start looking and not a finding. Review every one, not the first few: rule out what the facts show is noise, read the code of the rest, and keep the ones that show something worth acting on or knowing. Write { "pools": { "<pool id>": ["<ref>", ...] } } with at most max refs per pool, in the order the page should show them ([] when none is worth it), then run --slots --shortlist FILE and render with the same --shortlist.',
  };
}
