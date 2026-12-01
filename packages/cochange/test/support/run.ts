import type { CliDefinition } from "@code-health/cli-kit/run-cli";
import { runInProcess, type Run } from "@code-health/fixtures/cli-testing";
import { cli as realCli } from "../../src/cli.ts";

export type { Run };

/** Runs the CLI in-process against a repository, as the bundle would from its working directory. */
export function runCochange(cwd: string, argv: string[], cli: CliDefinition = realCli): Promise<Run> {
  return runInProcess(cli, cwd, argv, false);
}

/** As `runCochange`, but stdout is a terminal, so the default output is the human readable table. */
export function runCochangeOnTerminal(cwd: string, argv: string[], cli: CliDefinition = realCli): Promise<Run> {
  return runInProcess(cli, cwd, argv, true);
}

/**
 * The arguments of a report run that is not about shortlisting: `--slots` and a render take `--shortlist metric`,
 * the metric's first few marked as not reviewed, unless the arguments already choose a shortlist.
 */
export function metricShortlist(args: string[]): string[] {
  const needs = (args.includes("--slots") || args.includes("--notes")) && !args.includes("--shortlist") && !args.includes("--candidates");
  return needs ? [...args, "--shortlist", "metric"] : args;
}
