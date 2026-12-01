---
name: reports
description: Use when the user wants every code health report at once, a full report set, a complete health check or audit of the whole repository written up as pages, or "all the reports" to read or share, rather than one answer or one tool's page. Stores the results the reports read in the right order, reviews every candidate before shortlisting what each page judges, renders each tool's pages (overview, hotspots, coupling, knowledge, structure, locality, complexity and locality trends, an X-Ray of the top hotspot and, on a branch, the change summary), writes the judgement slots of each, and leaves an index. For a single report, or a question one tool answers, use that tool's skill.
argument-hint: "[page...] [--skip page...] [--md] [--out DIR] [BASE]"
allowed-tools:
  - Bash(node ${CLAUDE_PLUGIN_ROOT}/dist/cochange.mjs *)
  - Bash(node ${CLAUDE_PLUGIN_ROOT}/dist/complexity.mjs *)
  - Bash(node ${CLAUDE_PLUGIN_ROOT}/dist/structure.mjs *)
  - Bash(node ${CLAUDE_PLUGIN_ROOT}/dist/locality.mjs *)
---

# Reports

Every tool in the suite renders its own pages: the CLI computes every number, table and chart, and you write only the judgement slots. This skill runs them together, in the order that lets each page read what the others stored, and leaves one folder with every page and an index. It writes reports only. It never edits code, moves a file or commits.

The four CLIs, written out in full because the commands this skill runs do not see `${CLAUDE_PLUGIN_ROOT}`:

```
node ${CLAUDE_PLUGIN_ROOT}/dist/cochange.mjs
node ${CLAUDE_PLUGIN_ROOT}/dist/complexity.mjs
node ${CLAUDE_PLUGIN_ROOT}/dist/structure.mjs
node ${CLAUDE_PLUGIN_ROOT}/dist/locality.mjs
```

Each page follows [references/reports.md](references/reports.md): `--slots`, read the data, write notes.json, render. Read that first. What follows is only what running all of them together adds.

## Arguments

Invoked as `/code-health:reports <arguments>`, what follows the name arrives as `ARGUMENTS`. Page names (as in the Step 2 table: `structure`, `locality`, `locality-trends`, `complexity-trends`, `hotspots`, `coupling`, `knowledge`, `xray`, `change`, `overview`): write only those, plus what they read. `--skip`: leave those out. `--md`: render Markdown beside HTML. `--out DIR`: write there instead, which must be outside the repository or ignored by git. A revision: the base of the change page. Nothing: the default set. Words that are none of these are the user's request in their own terms.

## Before you start

Run everything from the repository root.

1. **A clean working tree.** A tool stores the result the other reports read only from a whole-repository run on a clean tree, and a report reads a stored result only when it describes the current commit with no uncommitted work. With uncommitted changes, every page that reads another tool's result says it is missing. Tell the user, and ask whether to commit or stash first, or to go on with those sections empty.
2. **A full clone.** If a command reports a shallow clone, say history is truncated and stop, unless `code-health.json` states a history window or the user gives one with `--since`. Do not deepen the clone yourself.
3. **Somewhere git ignores to write.** Notes and pages written as untracked files make the tree dirty, and every result stored after that is ignored. Write everything to `.cache/code-health/pages/<short HEAD>/`, which git ignores, unless the user names a folder outside the repository or one git ignores. Create it with the first `--out`; the CLIs create missing folders.
4. **Nothing commits in between.** Each slots file carries a stamp of the commit, the config and the stored results it read. A commit, a config edit or a new stored result between `--slots` and the render makes the render refuse with exit 2. If that happens, run `--slots` for that report again and rewrite its notes.

## Step 1: store what the reports read

Run these in this order, each as a whole-repository run with no path argument. `--limit 1` keeps the printed output small; the stored result is always whole.

```
node ${CLAUDE_PLUGIN_ROOT}/dist/complexity.mjs files --json --limit 1
node ${CLAUDE_PLUGIN_ROOT}/dist/complexity.mjs analyse --json --limit 1
node ${CLAUDE_PLUGIN_ROOT}/dist/complexity.mjs fixes --json --limit 1
node ${CLAUDE_PLUGIN_ROOT}/dist/structure.mjs cycles --json --limit 1
node ${CLAUDE_PLUGIN_ROOT}/dist/structure.mjs hidden --json --limit 1
node ${CLAUDE_PLUGIN_ROOT}/dist/locality.mjs analyse --json --limit 1
```

| Stored result | Read by |
|---|---|
| `complexity files` | hotspots (complexity per file; without it the hotspot ranking uses the indentation proxy) |
| `complexity analyse` | overview, hotspots X-Ray |
| `complexity fixes` | hotspots X-Ray |
| `structure cycles` | overview |
| `structure hidden` | coupling (hidden coupling) |
| `locality analyse` | overview, and the structure ranking of cycles |

A command that exits non-zero leaves its result unstored. Note which, and why, from its error, and go on: the pages that read it say so in a line, and you say so in the index. On a very large history, `complexity fixes` parses old revisions and can take long; `--max-commits N` bounds it, and the X-Ray then covers part of the window, which you say.

## Step 2: write each page

The default set, in the order to write it. Write the overview last, so its first-look judgement draws on every other page.

| Page | Command | Notes |
|---|---|---|
| structure | `structure.mjs report structure` | |
| locality | `locality.mjs report locality` | dry-run move plans only; it never moves anything |
| locality-trends | `locality.mjs report trends` | |
| complexity-trends | `complexity.mjs report trends` | |
| hotspots | `cochange.mjs report hotspots` | the largest pool to review; one judgement per shortlisted file |
| coupling | `cochange.mjs report coupling` | |
| knowledge | `cochange.mjs report knowledge` | fills the blame cache, so the first run is slow |
| xray | `complexity.mjs report xray <file>` | the first file of your hotspots shortlist that has a measured function |
| change | `cochange.mjs report change <base>..HEAD` | only on a branch with commits ahead of its base; see below |
| overview | `cochange.mjs report overview` | last |

Leave out what the user excludes, and add only what they ask for. For each page, with `<dir>` the output folder and `<name>` the page's name from the table, first see whether it has a list to choose:

```
node ${CLAUDE_PLUGIN_ROOT}/dist/<tool>.mjs report <kind> [args] --candidates --out <dir>/<name>.candidates.json
```

A page whose `pools` is empty has nothing to choose: go to `--slots` without `--shortlist`. Otherwise **review before you list.** Hotspots, locality, structure and coupling each judge a few of what can be hundreds of candidates, and the metric order they come in is where to look, not what matters. Follow step 0 of reports.md for each pool: rule out the noise the facts show, read the code of the rest, and keep up to `max` worth a judgement, in your order. This is most of the work of the whole set, and the point of it: a page that judges the metric's first ten tells the reader nothing the CLI did not. Write `<dir>/<name>.shortlist.json` and pass `--shortlist <dir>/<name>.shortlist.json` to `--slots` and to the render. Do not use `--shortlist metric` unless the user asks for an unreviewed draft, and then say so in the index.

```
node ${CLAUDE_PLUGIN_ROOT}/dist/<tool>.mjs report <kind> [args] [--shortlist <file>] --slots --out <dir>/<name>.slots.json
```

Read `<dir>/<name>.slots.json`: `slots` first, then `data.header` (the evidence grade, the history window and the exclusions) and `data.limits`, then the sections the slots are about. Some slots files are large, so read the parts you need rather than all of it. Write `<dir>/<name>.notes.json` as reports.md says, then render:

```
node ${CLAUDE_PLUGIN_ROOT}/dist/<tool>.mjs report <kind> [args] [--shortlist <file>] --notes <dir>/<name>.notes.json --format html --out <dir>/<name>.html
```

Add `--format md --out <dir>/<name>.md` as a second render when the user wants Markdown. Pass the same arguments, the same `--shortlist` and the same `--judged` to `--slots` and to the render, or the stamp will not match.

**One review, several pages.** The pools overlap: a hotspot is often a locality candidate or in a cycle. Review a file once and carry what you found to every pool it appears in, so the shortlists agree with each other, or differ for a reason the page's view gives.

**The X-Ray.** Take the file from your hotspots shortlist: the first shortlisted file the complexity data measures. If the shortlist is empty, or `complexity xray` says the file has no measured function, try the next, and leave the X-Ray out after three, saying why.

**The change page.** Write it only when the user asks about a branch, or HEAD is on a branch other than the default one with commits ahead of it. Find the base with `git merge-base HEAD <default branch>` and pass it as `<base>..HEAD`. Before `--slots`, store the evidence the page reads, in the output folder:

```
node ${CLAUDE_PLUGIN_ROOT}/dist/complexity.mjs check --base <base> --json > <dir>/complexity-check.json
node ${CLAUDE_PLUGIN_ROOT}/dist/structure.mjs check --base <base> --json > <dir>/structure-check.json
```

and pass each with `--evidence <file>` to both `--slots` and the render. Both checks exit with 1 when they find a regression; that is a finding for the page, not a failure of the run. Without them the page says the comparison was not passed in. On the default branch with nothing ahead, leave the change page out and say why.

## Writing the judgements

Each page is judged on its own data, by the rules in reports.md: cite only values the page shows, say how strong the evidence is, label rather than decide, name the next step. Running them together adds three rules.

- **Keep one story.** The same file can be a hotspot, an X-Ray subject, a locality candidate and a cycle member. Judge it the same way on every page, or say on the later page why this view changes the judgement.
- **The overview points, it does not repeat.** Its `first-look` slot names what to look at first across the whole set. Name the page that holds the detail, and do not restate numbers the other pages show.
- **One evidence grade.** Every page shows the same grade for the same window. With `weak`, every history-based judgement on every page is tentative, and says so.

## The index

Write `<dir>/index.md`: one line per page with a link to its HTML file and what the page covers, the overview first; then, for each page with a shortlist, how many candidates you reviewed and how many you kept (the counts the page shows); then each page you left out, with why; then each stored result that failed in step 1, with its error. The index holds no numbers and no judgement of its own: those are on the pages.

## Reporting

When you finish, tell the user, briefly:

1. Where the pages are, the overview first, and that `.cache/code-health/` can be deleted at any time, so they should copy the folder to keep it.
2. The overview's first look, in a sentence or two, with the page that has the detail.
3. What is missing and why: pages left out, stored results that failed, a weak evidence grade, a shallow clone, uncommitted work.
4. The skill to use for a follow-up: `complexity` to simplify a function, `locality` to move a unit, `structure` to break a cycle, `cochange` to brief before an edit, `change-risk` to route a review, `abandonment` for knowledge loss. Offer; do not start.

## Reference

- [references/reports.md](references/reports.md): the steps and rules for one page: slots, notes, rendering and what to write.
- [references/red-flags.md](references/red-flags.md): the shared design vocabulary the judgements use.
