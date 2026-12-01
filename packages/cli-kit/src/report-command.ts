import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { validateNotes } from "@code-health/report/notes";
import { ReportError, type Format } from "@code-health/report/protocol";
import type { Report, ReportBuild } from "@code-health/report/report-model";
import { renderReport } from "@code-health/report/render";
import { slotsDocument } from "@code-health/report/slots-document";
import { makeStamp } from "@code-health/report/stamp";
import type { OptionSpec } from "./args.ts";
import { usageError } from "./errors.ts";
import type { Command, CommandContext, CommandOutput, SubcommandHelp } from "./run-cli.ts";
import { cachedBuild } from "./report-build-cache.ts";
import { readSiblings } from "./report-siblings.ts";
import { serialise } from "./serialise.ts";
import { attachShortlist, candidatesDocument, readShortlist, shortlistProblems } from "./report-shortlist.ts";
import { needsShortlist, shortlistLimit } from "@code-health/report/shortlist";
import { canonical } from "@code-health/report/json";

/** One kind of report a plugin offers: the word typed after `report`, and the data and slots it builds. */
export interface ReportKind {
  summary: string;
  /** The positional arguments after the kind, shown in its usage line: `FILE`, `[BASE..HEAD]`. */
  usage?: string;
  /** The kind's own options. */
  options?: OptionSpec;
  /** What each of the kind's own options means. */
  optionHelp?: Record<string, string>;
  /**
   * Computes the report's data, its slots and its stamp inputs. `context.positionals` holds the arguments after the
   * kind. Everything in the result must follow from the repository, the config and the arguments, so a second run
   * gives the same data and the same stamp. Put whatever else the data depends on (stored results read, a window)
   * in `inputs`.
   */
  build(context: CommandContext): ReportBuild | Promise<ReportBuild>;
  /**
   * Whatever else the build depends on that is not HEAD, the config, the arguments, the stored results, the
   * history store or the identity files, which the kit already checks (see `report-build-cache.ts`): the commits
   * a branch name resolves to, the content of a file named by an option. Return plain JSON; the stored build is
   * reused only when it is equal. Cheap: it runs on every call, before the build is looked up.
   */
  dependsOn?(context: CommandContext): unknown | Promise<unknown>;
}

const protocolOptions = {
  candidates: { type: "boolean" },
  shortlist: { type: "string" },
  judged: { type: "string" },
  slots: { type: "boolean" },
  notes: { type: "string" },
  format: { type: "string" },
  out: { type: "string" },
  compact: { type: "boolean" },
  "no-cache": { type: "boolean" },
} satisfies OptionSpec;

const protocolOptionHelp: Record<string, string> = {
  candidates: "print every candidate of the report's judged lists, in metric order, to review before choosing a shortlist",
  judged: "the most candidates each judged list holds, in place of the report's own number",
  shortlist: "the shortlist file, { pools: { <pool id>: [refs] } }, chosen after reviewing --candidates; or metric, to take the metric's first few and say on the page they were not reviewed",
  slots: "print the report's data and judgement slots as JSON",
  notes: "the notes file to render: { stamp, notes }, with one entry per slot id",
  format: "html or md. md without --notes is a data-only draft; html needs --notes",
  out: "write the output to this file instead of stdout",
  compact: "md only: the short header used in a pull request comment",
  "no-cache": "compute the report and its analyses again instead of reading what an earlier run stored, and store the new report build",
};

const protocolOptionNames = Object.keys(protocolOptions);

/**
 * A plugin's `report` command. A kind that judges some of many candidates (it returns `pools`) runs a step
 * first: `--candidates` prints every candidate, the agent reviews them and writes a shortlist, and `--slots` and the
 * render take it with `--shortlist FILE` (or `--shortlist metric`, which the page reports as not reviewed). Then
 * each kind runs in two steps: `--slots` prints JSON (the kind, a stamp, the data and
 * the slots), and `--notes FILE --format html|md` renders the agent's notes. Rendering exits with 2, naming every
 * problem, when the stamp does not match, a slot has no entry or an empty one, an entry names no slot, or a
 * shape or length is wrong. `--format md` alone prints a draft with the slots marked "not yet written".
 * The build is stored under `.cache/code-health/report-builds/` and read back when the second step runs, so
 * rendering does not compute the report again (`--no-cache` computes it again). A plugin adds a report by adding a kind here.
 */
export function reportCommand(kinds: Record<string, ReportKind>): Command {
  const names = Object.keys(kinds);
  const kindOptions = Object.assign({}, ...Object.values(kinds).map((k) => k.options ?? {})) as OptionSpec;
  const subcommands: Record<string, SubcommandHelp> = Object.fromEntries(
    Object.entries(kinds).map(([name, kind]): [string, SubcommandHelp] => [name, { summary: kind.summary, options: [...new Set([...protocolOptionNames, ...Object.keys(kind.options ?? {})])] }]),
  );
  return {
    summary: "Write a report: --slots prints its data and judgement slots, --notes renders the notes as html or markdown",
    usage: "<report> [args]",
    options: { ...kindOptions, ...protocolOptions },
    optionHelp: Object.assign({}, ...Object.values(kinds).map((k) => k.optionHelp ?? {}), protocolOptionHelp),
    subcommands,
    async run(context): Promise<CommandOutput> {
      const [name, ...args] = context.positionals;
      if (name === undefined) throw usageError(`report needs a report name: ${names.join(", ")}`);
      const kind = kinds[name];
      if (kind === undefined) throw usageError(`unknown report "${name}"; reports: ${names.join(", ")}`);
      const request = readRequest(context);
      readJudged(context.values.judged);
      // The candidates are the same whatever the shortlist, so --candidates builds without one.
      const choice = request.candidates ? undefined : readShortlist(context.values.shortlist, context.cwd);
      const values = request.candidates ? Object.fromEntries(Object.entries(context.values).filter(([key]) => key !== "shortlist")) : context.values;
      const own = { ...context, positionals: args, values };
      attachShortlist(own, choice);
      const dependsOn =
        kind.dependsOn === undefined && choice === undefined
          ? undefined
          : async () => ({ kind: kind.dependsOn === undefined ? null : await kind.dependsOn(own), shortlist: choice ?? null });
      const build = await cachedBuild(own, name, dependsOn, async () => kind.build(own));
      // An empty judged list has nothing to judge or to choose; one that shows every candidate needs no review.
      const pools = (build.pools ?? []).filter((p) => p.candidates.length > 0);
      const choosing = pools.filter(needsShortlist);
      if (request.candidates) return emit(serialise(candidatesDocument(name, context.repo.head, pools)), request, context.cwd);
      if (choosing.length > 0 && (request.slots || request.notes !== undefined) && choice === undefined) {
        throw usageError(
          `the ${name} report judges ${choosing.map((p) => `${p.title.toLowerCase()} (${p.max} of ${p.candidates.length})`).join(" and ")}, chosen from many candidates. ` +
            "A metric's first few are not a finding: run --candidates, review every candidate, write a shortlist file, and pass it with --shortlist FILE to --slots and to the render (--shortlist metric takes the metric's first few, and the page says they were not reviewed)",
        );
      }
      if (choice !== undefined) {
        const problems = shortlistProblems(pools, choice);
        if (problems.length > 0) throw usageError(`the shortlist cannot be used:\n- ${problems.join("\n- ")}`);
      }
      const report: Report = {
        ...build,
        limits: [...build.limits, ...pools.map(shortlistLimit)],
        kind: name,
        header: { repo: repoName(context.repo.root), commit: context.repo.head, date: context.repo.headCommitDate.slice(0, 10), configHash: context.config.hash, ...build.header },
        stamp: makeStamp(name, context.repo.head, context.config.hash, pools.length === 0 ? build.inputs : { ...build.inputs, shortlist: JSON.parse(canonical(pools.map((p) => ({ pool: p.id, chosen: p.chosen, reviewed: p.reviewed })))) }),
      };
      try {
        const text = request.slots ? serialise(slotsDocument(report)) : produce(report, request, context.cwd);
        return emit(text, request, context.cwd);
      } catch (error) {
        if (error instanceof ReportError) throw usageError(error.message);
        throw error;
      }
    },
  };
}

/** Checks `--judged`: a whole number from 1. `shortlistPool` reads it. */
function readJudged(value: unknown): void {
  if (value === undefined) return;
  if (typeof value !== "string" || !/^[1-9][0-9]*$/.test(value)) throw usageError(`--judged must be a whole number from 1, got "${String(value)}"`);
}

/** Prints the text, or writes it to `--out` and says so. */
function emit(text: string, request: Request, cwd: string): CommandOutput {
  if (request.out === undefined) return { results: [], text };
  const file = resolve(cwd, request.out);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, text);
  return { results: [], text: `wrote ${request.out}\n` };
}

interface Request {
  candidates: boolean;
  slots: boolean;
  notes: string | undefined;
  format: Format | undefined;
  out: string | undefined;
  compact: boolean;
}

function readRequest(context: CommandContext): Request {
  const { candidates, slots, notes, format, out, compact } = context.values;
  const text = (value: unknown, option: string): string | undefined => {
    if (value === undefined) return undefined;
    if (typeof value !== "string" || value === "") throw usageError(`--${option} needs a value`);
    return value;
  };
  const chosen = text(format, "format");
  if (chosen !== undefined && chosen !== "html" && chosen !== "md") throw usageError(`--format must be html or md, got "${chosen}"`);
  const request: Request = { candidates: candidates === true, slots: slots === true, notes: text(notes, "notes"), format: chosen as Format | undefined, out: text(out, "out"), compact: compact === true };
  if (request.candidates) {
    if (request.slots || request.notes !== undefined || request.format !== undefined || request.compact) throw usageError("--candidates prints the candidates and takes no --slots, --notes, --format or --compact");
    return request;
  }
  if (request.slots) {
    if (request.notes !== undefined || request.format !== undefined || request.compact) throw usageError("--slots prints the slots and takes no --notes, --format or --compact");
  } else if (request.notes === undefined && request.format !== "md") {
    throw usageError(
      request.format === "html"
        ? "html needs notes: run with --slots, write the notes file, then run with --notes FILE --format html"
        : "say what to print: --slots for the data and slots, --notes FILE --format html|md to render notes, or --format md for a draft without notes",
    );
  }
  if (request.compact && (request.format ?? "md") !== "md") throw usageError("--compact is for --format md");
  return request;
}

function produce(report: Report, request: Request, cwd: string): string {
  const siblings = readSiblings(request.out === undefined ? undefined : resolve(cwd, request.out), report.kind, report.header.commit);
  const format = request.format ?? "md";
  if (request.notes === undefined) return renderReport(report, format, undefined, { compact: request.compact });
  let document: unknown;
  try {
    document = JSON.parse(readFileSync(resolve(cwd, request.notes), "utf8"));
  } catch (error) {
    throw new ReportError(`cannot read the notes file ${request.notes}: ${error instanceof Error ? error.message : String(error)}`);
  }
  return renderReport(report, format, validateNotes(report, document), { compact: request.compact, siblings });
}

/** The repository's name for the report header: the folder the working tree is in. */
function repoName(root: string): string {
  return root.split(/[\\/]/).filter(Boolean).pop() ?? root;
}
