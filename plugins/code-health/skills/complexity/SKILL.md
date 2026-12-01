---
name: complexity
description: Use when code is hard to understand or follow, a function is too complex, deeply nested or confusing, the user asks what to simplify or where the complexity is, wants cognitive or cyclomatic complexity measured, a bumpy road or tangled function reduced, a refactor of a complicated function planned, shallow modules or pass-through wrapper functions found, a complexity check added to CI or pre-commit, or a function about to be changed. Finds the functions that are hardest to understand, explains where each one's complexity comes from, and guides simplifications that make the code easier to read without scattering it into shallow helpers.
argument-hint: "[path | path#Function]"
allowed-tools: Bash(node ${CLAUDE_PLUGIN_ROOT}/dist/complexity.mjs *)
---

# Complexity

The CLI measures how hard individual functions are to understand. This skill holds the judgement: what to
simplify, how, and when to leave code alone. The CLI never edits code. You do, one simplification at a time.

Run the CLI as `node ${CLAUDE_PLUGIN_ROOT}/dist/complexity.mjs <command> --json`. Output is JSON when stdout is not a terminal,
and `--limit` (default 20) and `--fields` keep it small. Never ask for a whole repository when the top ten answer the question.

## Arguments

Invoked as `/code-health:complexity <arguments>`, what follows the name arrives as `ARGUMENTS`. A file or folder: limit `analyse` to it. A function id (`path#Name`, as `analyse` prints it): go straight to `explain` on it. Nothing: find the functions that matter across the repository. Words that are none of these are the user's request in their own terms.

## Principles

- A metric says where to look. A red flag says what is wrong. Name the red flag for every function you act on
  (see [references/red-flags.md](references/red-flags.md)), usually *nonobvious code*, *special-general mixture*
  or *shallow module*. A finding with no red flag and no evidence that the code costs anyone anything is a candidate for
  dismissal.
- Complexity that nobody changes is cheap. Complexity in code that changes often is expensive. Rank by the second.
- The measure is a leading indicator. The outcome is that changing the code got cheaper: fewer commits to get a change
  right, fewer files read to understand it. Report the outcome, not only the score.
- Length is never a problem alone. A long, linear function is often clearer than five shallow fragments.

## Find the functions that matter

1. Ask what is hard to understand:

   ```
   node ${CLAUDE_PLUGIN_ROOT}/dist/complexity.mjs analyse --json --limit 10
   ```

   Each row is a production function with its metrics, a `score` (its cognitive complexity by default), percentiles, the
   `dominant` metric of its highest percentile, a `role` and `labels` such as `cognitive-high` or `bumpy-road`. Read `layers` and `skipped` first: a language with no structural adapter,
   and no lexical profile with measured agreement, gets file-level numbers only, and the output says so. Do not
   present a lexical value as exact. The `agreement` section carries the rate that released it.
   `parseCoverage` gives the share of parsed files with syntax errors, and a notice says when it is above the
   `syntaxErrorPercent` guideline: those files' functions may be incomplete, so say so before ranking from them.
   `filesWithSyntaxErrors` lists each such file with the line, column and text of its first error.

2. The default order is cognitive complexity, highest first, then nesting, then cyclomatic complexity, then length,
   then path, so a tie is broken by a metric the row shows (`ranking.sortedBy` and a `Notice: sorted by` line in a table
   say which keys were used). A long keyword switch or a constructor with many parameters is an outlier of one metric
   and does not outrank a function that is hard to follow, but it keeps its column and its percentile, and `--by` takes
   another order: `max-percentile` (the highest percentile of any selected metric, `dominant` names it), a metric name
   such as `cyclomatic` or `length`, or `change-weighted`, the hotspot order: that percentile times the file's change
   weight, so complex code that has not changed in the window has weight 0 and ranks last, and the top of the list is
   code that is both hard to read and edited (`ranking.changeWeighted` is true). Each row carries both percentile
   scores, `fileRevisions` (the file's changes in the window, not the function's own: `analyse --with-fixes` adds the
   function's `unitRevisions`) and `changeWeight`. When `ranking.changeWeightsAvailable` is false (change weighting is
   off, or the clone is shallow), check history yourself with `git log --oneline -- <path>` before spending effort on a
   function.

   Test code is not in the rows. A file is a test by its language's naming conventions and the `testPatterns` of
   `code-health.json`, and `tests` in the JSON (and a notice in a table) says how many test functions were left out and
   lists the first ten. `--include-tests` puts them in the one list, each row with its `role`. `files`, `fixes` and
   `depth` do the same. Test code inside a production file (a Rust `#[cfg(test)]` module) is test code too: `files`
   counts its lines in `testCodeLines` and its functions in `testFunctions`, apart from `codeLines` and `functions`.
   Say how many tests were left out when you report the top of the list.

   `possibleNonProductionFolders` in the JSON (and a notice in a table) names the folders such as `examples/`,
   `samples/`, `playground/` and `benches/` whose files are ranked as production code, with their share of the
   production files. When rows from them are near the top, say so, and that listing the folder in `exclude` leaves it out.

3. For files, use `files`. A run over the whole repository on a clean tree stores the report the other tools read.

   ```
   node ${CLAUDE_PLUGIN_ROOT}/dist/complexity.mjs files --json --limit 10
   ```

   It lists the files with a measured function first, by indentation complexity, then the files with none
   (`functions` 0: declarations, headers, data), which `explain` and `report xray` cannot break down.

4. To see only what a branch changed, use `diff main..HEAD`, or `diff main` for the working tree.

5. To find layers that add nothing, use `depth`:

   ```
   node ${CLAUDE_PLUGIN_ROOT}/dist/complexity.mjs depth --json --limit 10
   ```

   It lists exported functions, classes and modules by interface depth (syntax nodes of implementation per element of
   interface), plus the exported functions and public methods whose whole body forwards to one call. A function the
   language does not export (private, internal, package-private, lower-case, underscore-prefixed) has no row, and
   `summary.passThroughNotExported` counts the pass-throughs left out. A row labelled `pass-through` names the call it
   forwards to. A pass-through also labelled `required` implements or overrides an inherited method, or is called by a
   framework through an attribute (`required` says which: `interface` or `entry-point`), so it cannot be inlined: those
   rows come after the removable pass-throughs, and `summary.passThroughByKind` counts each kind. A row labelled
   `shallow` hides little behind its interface. Both are signals to review against the
   *shallow module* and *pass-through method* red flags, never findings on their own: read the function, and the
   callers, before acting. The guideline is `interfaceDepth.shallow`, and depth needs a structural adapter, so
   other languages are counted in `summary.filesWithoutAdapter` and not listed. Details in
   [references/metrics.md](references/metrics.md).

6. To see which functions the bug fixes keep changing, use `fixes`, or `analyse --with-fixes` to add the figures to the
   ranking:

   ```
   node ${CLAUDE_PLUGIN_ROOT}/dist/complexity.mjs fixes --json --limit 10
   ```

   Each row has `fixCommits` (changes that landed on the main line and are fixes by their own title), `unitRevisions`, `fixShare`, `reviewFixes` (fixes made on a branch before it merged, never counted in `fixCommits`), the function's current `cognitive` complexity and the `evidence`
   changes, and a function renamed or moved keeps its history. A row labelled `low evidence` has fewer than 3 revisions
   in the window, so its `fixShare` rests on little history. Read the header first: `fixConvention.note` says when no
   landed title uses a recognisable fix form so the commit messages probably do not follow a convention the patterns can use, `fixesExcluded` counts the changes left out
   because the change has a non-fix Conventional Commits type, or the fix was about typos, spelling, lint or formatting, and `commits` says how many commits were skipped.
   The run covers the whole window and parses historical revisions, so on a very large history bound it with
   `--max-commits N`, and say that the figures then cover part of the window. Details in
   [references/fixes.md](references/fixes.md).

## Locate the cost

Run `explain` on the function, with its id from the `analyse` row:

```
node ${CLAUDE_PLUGIN_ROOT}/dist/complexity.mjs explain src/orders.ts#Cart.total --json
```

It lists each increment with its line, the construct, the amount and the nesting that added to it, largest amount
first and then by line. It prints the first 20 (`truncated.total` says how many there are); `--limit all` prints every
increment, which you need to add them up or to see every line. Read it as a budget: the lines with the largest amounts
are where to work. A deeply nested `if` costs its depth. Each
sequence of `&&` or `||` costs one. `else` costs one, so does recursion, and a labelled `break` or `continue`.
`node ${CLAUDE_PLUGIN_ROOT}/dist/complexity.mjs explain cognitive` (or `cyclomatic`, `nesting`, `parameters`, `bumpy-road`) describes what a label means.

Cognitive complexity measures readability. Cyclomatic complexity measures how many paths a test suite must cover. When
they disagree, a high cyclomatic score over a low cognitive one is usually a flat `switch` or a chain of independent
guards: leave it, and cover it with tests. A high cognitive score is the one that costs a reader.

## Before changing anything

1. **Tests first.** Every simplification is a behaviour-preserving refactoring. If the function is not covered by tests,
   write characterisation tests that pin down what it does now, including its odd cases, and commit them on their own.
   A refactoring with no tests is a rewrite.
2. **Check the consumers** with a search for the function's name. A function many files call is multiplied by every
   consumer, so it is the first place to look for red flags and the last place to be careless.
3. **Look at what the codebase already does nearby.** Prefer its idioms for dispatch, errors and options. Do not introduce
   a pattern the code does not already use without asking.

## The remedy policy

Work down this list and stop at the first step that is enough. The detail and examples are in
[references/remedies.md](references/remedies.md).

1. **Simplify by deleting.** Guard clauses instead of nested `if`. Removing dead or impossible branches. Replacing a flag
   parameter with two call paths at the callers. Defining error cases out of existence. Using the standard library for
   what the code does by hand. Each of these removes decisions, so the score falls because the code is simpler.
2. **Flatten in place.** Return early. Invert a condition to remove an `else`. Merge branches that do the same thing.
   Hoist a repeated condition. Turn nested loops with a filter into a filter.
3. **Deepen rather than split.** If a function must be split, the extracted part has to be deep: a well-named unit that
   hides a decision and has a small interface. It stays in the same file and is not exported, unless evidence
   (consumers, co-change) says otherwise. Do not extract a bump, a branch or a block just because it is nested.
4. **Never game the metric.** Moving a conditional into a lookup object that encodes the same branching, splitting
   a function only to pass a guideline, or hiding `&&` chains in named booleans that are used once all count as
   regressions in review. If the branching is still there, so is the complexity.
5. **Inline what is not earning its keep.** A helper called once, that forwards its arguments, or that a reader must jump
   to in order to understand the caller, is a candidate for inlining. Removing a shallow layer deepens what remains.
   `depth` finds the forwarding ones. Inline a `pass-through` only after checking why it exists: a stable name for a callee
   that changes, or a dependency boundary, is a reason to keep it.

Do not touch a function because it is long, or because it is just over a guideline and cheap to read. Leave it and say
why. Ousterhout's position, which the suite follows: shallow decomposition is the problem, not length.

## Commit discipline

- One simplification per commit, with tests passing before and after. A reviewer never evaluates a simplification and a
  behaviour change together, and a revert must undo exactly one step.
- The commit message states the function, the red flag you judged present, what you did and the before and after
  values from `explain` or `diff`. If you went against a recommendation or judged a signal a false positive, say which
  and why.
- End the message with the trailer that keeps suite commits out of outcome windows:

  ```
  Code-Health: complexity/<rule>
  ```

  where `<rule>` is the label you acted on (`cognitive`, `cyclomatic`, `nesting`, `parameters`, `bumpy-road`).
  The trailer goes in the last paragraph of the message, after the subject and body.
- Do not combine a simplification with a move, a rename or a formatting change.

## Check your work

After each commit, measure the change and confirm it did what you meant:

```
node ${CLAUDE_PLUGIN_ROOT}/dist/complexity.mjs diff HEAD~1..HEAD --json
```

`delta` shows the change per metric. The score of the function should fall because decisions went away. Then run the gaming
check: if the function count of the file rose (`files` shows `functions`, and `diff` shows `summary.added`) while the
total fell by only a little, you probably split instead of simplifying. Say so, and reconsider.

Check depth as well: `files` shows `interfaceDepth` (the mean over the file's exported functions and classes) and
`passThroughs`. A rising function count with a falling `interfaceDepth`, or new `pass-through` rows, is the same sign
that the code was split, not simplified.

If a metric did not fall, do not chase it. A simplification that makes the code clearer and leaves the score is still a
good commit. A score that fell while the code got harder to follow is a bad one.

## Guard against regressions

`check` is the ratchet for CI and pre-commit. It compares the functions that changed with a base revision, and exits
with 1 on a new function above a guideline, or an existing one above a guideline that got worse. It never does so for a
function that stays under its guidelines, and it does not need a baseline file. See
[references/ci.md](references/ci.md) for the wiring, the exit codes and the configuration.

Run `node ${CLAUDE_PLUGIN_ROOT}/dist/complexity.mjs check --json` before committing work that adds or changes functions.
If it exits with 1, look at the function it names and simplify it: do not raise a guideline to make it pass. A raised guideline or a
per-path override in `code-health.json` is a decision for the owner of the code, with a reason recorded in the commit.

## Before editing a function

Nothing measures a file after an edit, so look before you change. Before you edit a function that `analyse` ranked above a
guideline, run `explain` on it (see Locate the cost) so you know which lines carry its complexity. The cheapest moment to
simplify is while the code is in your context and nothing is built on it yet. Apply the same remedy policy, in place first,
and run `check` before you commit.

## Reporting

When you finish, report in this order and keep it short:

1. What you changed, function by function, with the red flag cited and the before and after metrics.
2. What you left alone and why.
3. What the numbers cannot tell: lexical-only languages, code outside the ranked set, and, when `ranking.changeWeighted`
   is false, that the ranking is not weighted by change frequency.
4. The outcome to watch: whether the simplified functions are cheaper to change over the next commits. Once there are
   commits after the simplification, produce it with
   `node ${CLAUDE_PLUGIN_ROOT}/dist/complexity.mjs outcome <last-commit> [--from <first-commit>] [--projects-dir ~/.claude/projects] --json`
   and report `changeCost` (commits and lines churned per change in the acted-on files, with `fixCommitRate`), the
   `difference` against the comparison files, the `rank` as a leading indicator only, `gamingCheck` (say so when
   `suspected` is true: functions rose while interface depth fell) and `agentEffort` (files read and re-read per task
   that edited the files). State each sample size, and when a figure is null or `agentEffort` is `not-measured`, say
   the data cannot show it. Do not claim an effect from the acted-on files alone: the `difference` is what counts.

## Reference

- [references/metrics.md](references/metrics.md): how each metric is counted, the default guidelines and every config key.
- [references/remedies.md](references/remedies.md): the remedies with before and after examples, and the gaming patterns to refuse.
- [references/outcome.md](references/outcome.md): the `outcome` command, its instruments and how to read them.
- [references/fixes.md](references/fixes.md): the `fixes` command and `analyse --with-fixes`, how a function's fixes are counted and how to read the header.
- [references/ci.md](references/ci.md): `check` and `diff` in CI and pre-commit, exit codes, and choosing a base.
- [references/red-flags.md](references/red-flags.md): the shared design vocabulary.

To write a report (`report <kind>`), the CLI renders the page and you write only the judgement slots: follow [references/reports.md](references/reports.md). `report xray FILE` is the X-Ray of one file, with a judgement of each of its top 5 functions.

`report trends` shows size and cyclomatic complexity over time, as charts. It reads up to 12 revisions (`--samples N`, 2 to 60) spread evenly over time along the first-parent line within the history window, the same revisions `locality report trends` reads, and at each one measures the production code of every folder: code lines, functions, mean and largest cyclomatic complexity, functions above the cyclomatic guideline, and the percent of weighted complexity in those functions (a function's weight is its cyclomatic complexity times the square root of its code lines). A file counts for its folder and every folder above it, up to the repository. The page draws the growth of total complexity against code lines and functions, the percent above the guideline, the mean and the largest value, a line per large folder, a grid of small charts for the 12 folders with the most code lines, bars of each folder's change in code lines, and the gaming check's two figures (functions measured and mean interface depth). It has two slots: `trend` takes a verdict (`less-concentrated`, `no-clear-change`, `more-concentrated`) and `folders` takes up to three folders to look at (`look` or `expected-growth`). Code lines and total complexity rise whenever code is added, so judge by the mean and by complexity set against code lines. A mean that fell while the number of functions rose and interface depth fell is splitting, not simplification. It is a leading indicator: do not write that changes got cheaper.
