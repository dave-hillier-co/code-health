import type { Block } from "./block.ts";
import type { Cell } from "./components/ranked-table.ts";

/**
 * A judged list. A report that judges some of many candidates, such as the hotspots it writes a judgement for or
 * the moves it plans, does not take the first few by a metric: a metric order is a place to start looking, not a
 * finding. It offers every candidate as a pool, and the agent reviews the pool and passes the ones that matter
 * with `--shortlist`. Without a review the page says the list is the metric's first few and was not reviewed.
 */
export interface PoolCandidate {
  ref: string;
  label: string;
  /** The facts the agent reviews the candidate by: the metric and whatever else tells a real finding from noise. */
  values: Record<string, Cell>;
}

export interface Pool {
  id: string;
  /** What the shortlisted candidates become on the page: "Files with a judgement". */
  title: string;
  /** The metric order the candidates are in: "change frequency percentile, highest first". */
  order: string;
  /** The command that lists every candidate with all its facts, as the user would type it. */
  command: string;
  /** The most candidates the shortlist may hold. */
  max: number;
  /** What makes a candidate worth shortlisting, in the words an agent follows. */
  task: string;
  /** Every candidate, in the metric order. */
  candidates: PoolCandidate[];
  /** The refs on the page, in page order. */
  chosen: string[];
  /** True when the agent reviewed the pool and chose them; false when they are the metric's first `max`. */
  reviewed: boolean;
}

/** Whether the pool has more candidates than the list can show, so that showing some means choosing them. */
export const needsShortlist = (pool: Pool): boolean => pool.candidates.length > pool.max;

/** The notice that opens a judged list: whether it was reviewed, and how many of how many candidates it shows. */
export function shortlistNotice(pool: Pool): Block {
  const total = pool.candidates.length;
  const shown = pool.chosen.length;
  if (!pool.reviewed && !needsShortlist(pool)) {
    return { type: "notice", level: "notice", text: `All ${total} ${total === 1 ? "candidate has" : "candidates have"} a judgement, so nothing was left out to choose them.` };
  }
  if (pool.reviewed) {
    return {
      type: "notice",
      level: "notice",
      text:
        shown === 0
          ? `After a review of all ${total} candidates, none was shortlisted. \`${pool.command}\` lists them in the metric order (${pool.order}).`
          : `Shortlisted after a review of all ${total} candidates: ${shown === 1 ? "this one was chosen for what it shows, not for its place" : `these ${shown} were chosen for what they show, not for their place`} in the metric order (${pool.order})${shown === 1 ? "" : ", and are in the order chosen"}. \`${pool.command}\` lists every candidate.`,
    };
  }
  return {
    type: "notice",
    level: "warning",
    text: `Not reviewed: ${shown === 1 ? "this is the first" : `these are the first ${shown}`} of ${total} candidates in the metric order (${pool.order}), chosen by that order alone. A place in it is a reason to look, not a finding, and ${shown === 1 ? "it may not be the one that matters" : `these may not be the ${shown} that matter`}. \`${pool.command}\` lists every candidate.`,
  };
}

/** The Limits line for a judged list. */
export function shortlistLimit(pool: Pool): string {
  if (!pool.reviewed && !needsShortlist(pool)) return `${pool.title}: all ${pool.candidates.length} candidates.`;
  return pool.reviewed
    ? `${pool.title}: ${pool.chosen.length} of ${pool.candidates.length} candidates, shortlisted after review; the metric order (${pool.order}) did not choose them.`
    : `${pool.title}: the first ${pool.chosen.length} of ${pool.candidates.length} candidates in the metric order (${pool.order}), not reviewed, so the list says where the metric points and not what matters.`;
}
