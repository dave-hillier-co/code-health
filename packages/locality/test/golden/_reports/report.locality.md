# Locality report

- Repository: repo
- Analysed commit: `78ddadd4de155734ef2b56a253b72b25b5f87053`
- Date: 2025-01-01
- Config hash: `0000000000000000`
- Evidence grade: weak
- History window: 12 months of usable history; the analysis window is 12 months, 2024-01-01 to 2025-01-01
- Excluded:
  - units already beside their consumers (rule near-consumers): 16
  - units recommended blocked, held back by a dependency (listed below with their blockers): 3

## Summary

**Judgement: what this report says**

The helpers sit far from their consumers.

**Where the top candidates would move**

| # | Unit | From folder | To folder | Gain | Status |
| --- | --- | --- | --- | ---: | --- |
| 1 | src/shared/pair | src/shared/pair | src/reports | 6 | move: the planner can plan it |
| 2 | src/shared/utils/money.ts | src/shared/utils | src | 4 | move: the planner can plan it |
| 3 | src/shared/cycle/a.ts | src/shared/cycle | src/orders | 3 | move: the planner can plan it |
| 4 | src/shared/utils/invoice.ts | src/shared/utils | src/billing | 3 | move: the planner can plan it |
| 5 | src/shared/log.ts | src/shared | src | 2 | move: the planner can plan it |
| B1 | src/lib/kernel/tool.ts | src/lib/kernel | none: its own folder is its best until the blockers are resolved | 4 | blocked unit, marker on its folder; gain if unblocked; blocked by src/lib/kernel/core.ts |
| B2 | src/shared/pair/a.ts | src/shared/pair | none: its own folder is its best until the blockers are resolved | 3 | blocked unit, marker on its folder; gain if unblocked; blocked by src/shared/pair/core.ts |
| B3 | src/shared/pair/b.ts | src/shared/pair | none: its own folder is its best until the blockers are resolved | 3 | blocked unit, marker on its folder; gain if unblocked; blocked by src/shared/pair/core.ts |
| R1 | src/shared/helpers/mixed.ts | src/shared/helpers | no single target | 4 | split: marker on its folder, no arrow |
| R2 | src/shared/utils/slug.ts | src/shared/utils | no single target | 3 | inline: marker on its folder, no arrow |
| R3 | src/orders/place.ts | src | no single target | 2 | review: marker on its folder, no arrow |
| R4 | src/billing/index.ts | src/billing | no single target | 0 | inline: marker on its folder, no arrow |
| R5 | src/orders/audit.ts | src/orders | no single target | 0 | inline: marker on its folder, no arrow |

- Each folder is a row, indented under its parent. A folder with nothing of its own and one child is joined to that child.
- An arrow runs from the folder a unit is in to the folder it moves to. Its number is the unit's number in the table, its thickness grows with gain, and the row text prints the number and gain. A solid line and a dashed line are told apart by the word in the row text as well as by the dash.
- move: a unit of kind move with no blockers, which the planner can plan without --reason. Its number is its row in the moves table.
- blocked move (dashed line): a unit of kind move held back by blockers, drawn to its target folder with the gain it would have if they were resolved. B numbers are rows of the blocked table.
- blocked unit: a unit held back by blockers whose own folder is its best folder now, so there is no target to draw: a marker on its folder, with its first blocker. B numbers are rows of the blocked table.
- review: a unit of kind review: no single target, so a marker on its folder and no arrow. R numbers are rows of the reviews, splits and inlines table.
- split: a unit of kind split: no single target, so a marker on its folder and no arrow.
- inline: a unit of kind inline: no single target, so a marker on its folder and no arrow.
- consumers of: a folder with a file that uses the unit with that number
- Not drawn: 0 of 5 moves, 0 of 3 blocked units, 0 of 5 reviews, splits and inlines (the map draws the top 10 moves, 5 blocked units and 5 reviews, splits and inlines). Scrutinise units propose no move and are not drawn. Gain is net distance removed, against the locality.minDistance guideline of 2.

## Candidates

**What the analysis covered**

| Measure | Value |
| --- | --- |
| Files analysed | 31 |
| Units | 30 |
| Candidates of kind move, split, inline, scrutinise or review | 11 |
| Recommended blocked | 3 |
| Recommended inline | 3 |
| Recommended move | 5 |
| Recommended review | 1 |
| Recommended scrutinise | 1 |
| Recommended split | 1 |

**Moves the planner can plan without --reason (kind move), ordered by gain over the locality.minDistance guideline**

| # | Unit | Kind | Target | Gain (net distance removed) | Gain ÷ guideline (2) | Unit files | Consumer files | Consumer folders | Distance | Confidence |
| ---: | --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 1 | src/shared/pair | move | src/reports | 6 ▲ | 3 | 3 | 2 | 1 | 3 | normal |
| 2 | src/shared/utils/money.ts | move | src | 4 ▲ | 2 | 1 | 2 | 2 | 2 | normal |
| 3 | src/shared/cycle/a.ts | move | src/orders | 3 ▲ | 1.5 | 2 | 1 | 1 | 3 | normal |
| 4 | src/shared/utils/invoice.ts | move | src/billing | 3 ▲ | 1.5 | 1 | 1 | 1 | 3 | normal |
| 5 | src/shared/log.ts | move | src | 2 | 1 | 1 | 2 | 2 | 1 | normal |

_Guidelines order and label the rows and decide nothing. Gain (net distance removed) 2 (locality.minDistance), ▲ marks a value above it._

**Reviews, splits and inlines (the planner needs --reason for these), ordered by gain over the locality.minDistance guideline**

| # | Unit | Kind | Target | Gain (net distance removed) | Gain ÷ guideline (2) | Unit files | Consumer files | Consumer folders | Distance | Confidence |
| ---: | --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 1 | src/shared/helpers/mixed.ts | split | src | 4 ▲ | 3 | 1 | 2 | 2 | 2 | normal |
| 2 | src/shared/utils/slug.ts | inline | src/orders | 3 ▲ | 1.5 | 1 | 1 | 1 | 3 | normal |
| 3 | src/orders/place.ts | review | src/shared | 2 | 1 | 5 | 1 | 1 | 1 | normal |
| 4 | src/billing/index.ts | inline | src/billing | 0 | 0 | 1 | 0 | 0 | 0 | normal |
| 5 | src/orders/audit.ts | inline | src/orders | 0 | 0 | 1 | 1 | 1 | 0 | normal |

_Guidelines order and label the rows and decide nothing. Gain (net distance removed) 2 (locality.minDistance), ▲ marks a value above it._

**High fan-in units (kind scrutinise): consumer files are above the locality.highFanIn guideline, so no move is proposed. Ordered by consumer files. Consumer files are the distinct production files that use the unit; test files are not counted**

| # | Unit | Consumer files | Consumer files ÷ guideline (8) | Consumer folders | Confidence |
| ---: | --- | ---: | ---: | ---: | --- |
| 1 | src/shared/format.ts | 8 | 1 | 1 | normal |

_Guidelines order and label the rows and decide nothing. Consumer files 8 (locality.highFanIn), ▲ marks a value above it._

> **Notice:** All 10 candidates have a judgement, so nothing was left out to choose them.

## 1. src/shared/pair

**Candidate 1: src/shared/pair**

| Measure | Value |
| --- | --- |
| Kind | move (rule two-consumers) |
| Reason | Two consumers: move to the target. |
| Gain | 6 of net distance removed, against the locality.minDistance guideline of 2 |
| Net distance | 6 now, 0 at the target src/reports |
| Consumers | 2 files in 1 folder |
| Size | 3 files, 11 lines |
| Confidence | normal |
| Blockers | none |
| Move plan (dry run) | 3 files moved to src/reports, 2 imports rewritten in 2 files; 2 files outside the move edited to follow it |

**Judgement: src/shared/pair**

Verdict: do-it. It has few consumers and nothing blocks it. Risk: a missed consumer.

## 2. src/shared/utils/money.ts

**Candidate 2: src/shared/utils/money.ts**

| Measure | Value |
| --- | --- |
| Kind | move (rule two-consumers) |
| Reason | Two consumers: move to the target. |
| Gain | 4 of net distance removed, against the locality.minDistance guideline of 2 |
| Net distance | 6 now, 2 at the target src |
| Consumers | 2 files in 2 folders |
| Size | 1 file, 6 lines |
| Confidence | normal |
| Blockers | none |
| Move plan (dry run) | 1 file moved to src, 3 imports rewritten in 3 files; 3 files outside the move edited to follow it |

**Judgement: src/shared/utils/money.ts**

Verdict: do-it. It has few consumers and nothing blocks it. Risk: a missed consumer.

## 3. src/shared/cycle/a.ts

**Candidate 3: src/shared/cycle/a.ts**

| Measure | Value |
| --- | --- |
| Kind | move (rule single-consumer-tiny) |
| Reason | One consumer, and the unit is tiny: inline it. |
| Gain | 3 of net distance removed, against the locality.minDistance guideline of 2 |
| Net distance | 3 now, 0 at the target src/orders |
| Consumers | 1 file in 1 folder |
| Size | 2 files, 8 lines |
| Confidence | normal |
| Blockers | none |
| Move plan (dry run) | 2 files moved to src/orders, 1 import rewritten in 1 file; 1 file outside the move edited to follow it |

**Judgement: src/shared/cycle/a.ts**

Verdict: do-it. It has few consumers and nothing blocks it. Risk: a missed consumer.

## 4. src/shared/utils/invoice.ts

**Candidate 4: src/shared/utils/invoice.ts**

| Measure | Value |
| --- | --- |
| Kind | move (rule single-consumer-large) |
| Reason | One consumer and a large unit: move it next to the consumer, as its own module. |
| Gain | 3 of net distance removed, against the locality.minDistance guideline of 2 |
| Net distance | 3 now, 0 at the target src/billing |
| Consumers | 1 file in 1 folder |
| Size | 1 file, 164 lines |
| Confidence | normal |
| Blockers | none |
| Move plan (dry run) | 1 file moved to src/billing, 1 import rewritten in 1 file; 1 file outside the move edited to follow it |

**Judgement: src/shared/utils/invoice.ts**

Verdict: do-it. It has few consumers and nothing blocks it. Risk: a missed consumer.

## 5. src/shared/log.ts

**Candidate 5: src/shared/log.ts**

| Measure | Value |
| --- | --- |
| Kind | move (rule two-consumers) |
| Reason | Two consumers: move to the target. |
| Gain | 2 of net distance removed, against the locality.minDistance guideline of 2 |
| Net distance | 4 now, 2 at the target src |
| Consumers | 2 files in 2 folders |
| Size | 1 file, 3 lines |
| Confidence | normal |
| Blockers | none |
| Move plan (dry run) | 1 file moved to src, 2 imports rewritten in 2 files; 2 files outside the move edited to follow it |

**Judgement: src/shared/log.ts**

Verdict: do-it. It has few consumers and nothing blocks it. Risk: a missed consumer.

## 6. src/shared/helpers/mixed.ts

**Candidate 6: src/shared/helpers/mixed.ts**

| Measure | Value |
| --- | --- |
| Kind | split (rule mixed-exports) |
| Reason | Exports with disjoint consumers in different folders: split the file. `locality move` needs --reason for a split. |
| Gain | 4 of net distance removed, against the locality.minDistance guideline of 2 |
| Net distance | 6 now, 2 at the target src |
| Consumers | 2 files in 2 folders |
| Size | 1 file, 6 lines |
| Confidence | normal |
| Blockers | none |
| Move plan (dry run) | no plan: needs-reason; first: the analyser recommends split (mixed-exports), not a move: pass --reason to record why it moves anyway |

**Judgement: src/shared/helpers/mixed.ts**

Verdict: do-it. It has few consumers and nothing blocks it. Risk: a missed consumer.

## 7. src/shared/utils/slug.ts

**Candidate 7: src/shared/utils/slug.ts**

| Measure | Value |
| --- | --- |
| Kind | inline (rule single-consumer-tiny) |
| Reason | One consumer, and the unit is tiny: inline it. |
| Gain | 3 of net distance removed, against the locality.minDistance guideline of 2 |
| Net distance | 3 now, 0 at the target src/orders |
| Consumers | 1 file in 1 folder |
| Size | 1 file, 3 lines |
| Confidence | normal |
| Blockers | none |
| Move plan (dry run) | no plan: needs-reason; first: the analyser recommends inline (single-consumer-tiny), not a move: pass --reason to record why it moves anyway |

**Judgement: src/shared/utils/slug.ts**

Verdict: do-it. It has few consumers and nothing blocks it. Risk: a missed consumer.

## 8. src/orders/place.ts

**Candidate 8: src/orders/place.ts**

| Measure | Value |
| --- | --- |
| Kind | review (rule scattered-unit) |
| Reason | Guard: the unit's files live outside its entry file's folder, so its leaves are scored on their own. `locality move` needs --reason for a review. |
| Gain | 2 of net distance removed, against the locality.minDistance guideline of 2 |
| Net distance | 9 now, 7 at the target src/shared |
| Consumers | 1 file in 1 folder |
| Size | 5 files, 23 lines |
| Confidence | normal |
| Blockers | none |
| Move plan (dry run) | no plan: needs-reason; first: the analyser recommends review (scattered-unit), not a move: pass --reason to record why it moves anyway |

**Judgement: src/orders/place.ts**

Verdict: do-it. It has few consumers and nothing blocks it. Risk: a missed consumer.

## 9. src/billing/index.ts

**Candidate 9: src/billing/index.ts**

| Measure | Value |
| --- | --- |
| Kind | inline (rule single-consumer-barrel) |
| Reason | A barrel with one importing file: inline it by rewriting imports to the real definitions. |
| Gain | 0 of net distance removed, against the locality.minDistance guideline of 2 |
| Net distance | 0 now, 0 at the target src/billing |
| Consumers | 0 files in 0 folders |
| Size | 1 file, 1 line |
| Confidence | normal |
| Blockers | none |
| Move plan (dry run) | no plan: barrel; first: a barrel is inlined by rewriting its importer to the real definitions, not moved |

**Judgement: src/billing/index.ts**

Verdict: do-it. It has few consumers and nothing blocks it. Risk: a missed consumer.

## 10. src/orders/audit.ts

**Candidate 10: src/orders/audit.ts**

| Measure | Value |
| --- | --- |
| Kind | inline (rule pass-through) |
| Reason | A pass-through with one consumer: inline it. |
| Gain | 0 of net distance removed, against the locality.minDistance guideline of 2 |
| Net distance | 2 now, 2 at the target src/orders |
| Consumers | 1 file in 1 folder |
| Size | 1 file, 4 lines |
| Confidence | normal |
| Blockers | none |
| Move plan (dry run) | no plan: no-change; first: the unit already lives in src/orders |

**Judgement: src/orders/audit.ts**

Verdict: do-it. It has few consumers and nothing blocks it. Risk: a missed consumer.

## Consumer distance

**Distance from each unit's folder to its consumers' folders, in folder hops** (unit and consumer file pairs per bin)

| Bin | Count (unit and consumer file pairs) | Share |
| --- | ---: | ---: |
| 0 | 2 | 8.33% |
| 1 | 0 | 0% |
| 2 | 10 | 41.67% |
| 3 | 11 | 45.83% |
| 4 | 1 | 4.17% |
| 5 or more | 0 | 0% |

## Unresolved imports

> **Notice:** Every import the analysis read resolved, so no consumer is missing for that reason.

## Omitted, by reason

**What the analysis and this report left out, by reason**

| Left out | Count |
| --- | ---: |
| units already beside their consumers (rule near-consumers) | 16 |
| units recommended blocked, held back by a dependency (listed below with their blockers) | 3 |

> **Notice:** No unit was left without a proposed move.

**Units held back by blockers, by the gain if the blockers were resolved: units recommended blocked, and units of kind move that still have blockers (a blocker is a file the unit depends on that stays behind and lowers the gain)**

| # | Unit | Kind | Gain now (net distance removed) | Gain if the blockers were resolved (net distance removed) | Blockers |
| ---: | --- | --- | ---: | ---: | --- |
| 1 | src/lib/kernel/tool.ts | blocked | 0 | 4 | src/lib/kernel/core.ts |
| 2 | src/shared/pair/a.ts | blocked | 0 | 3 | src/shared/pair/core.ts |
| 3 | src/shared/pair/b.ts | blocked | 0 | 3 | src/shared/pair/core.ts |

> **Notice:** The history counts are zero because history is weak (12 months, 34 logical changes in the window, 1 active author address, agent identities included); history-only candidates need moderate or strong evidence.

## Limits

- Guidelines order and label results. They are heuristics for investigation and decide nothing.
- Three tables list candidates by kind: moves (top 15), reviews, splits and inlines (top 10) and scrutinise (top 10). Each says how many rows it leaves out. Move plans and judgements cover the shortlisted candidates. A unit of kind blocked, and a unit of kind move that has blockers, is listed only in the blocked table.
- A move plan is a dry run of the proposed move. The report never applies one.
- Gain is the net distance a move removes, against the locality.minDistance guideline. It does not say the move is worth its churn.
- The evidence grade is weak, so history-based evidence is tentative and the structure leads.
- Candidates with a move plan and a judgement: all 10 candidates.

**Judgement: what limits these results**

The helpers sit far from their consumers.
