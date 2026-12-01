#!/bin/sh
# Builds a small repository with a fixed history, then leaves an uncommitted edit in the working tree.
set -eu
git init -q --initial-branch=main
git config user.name "Eval Author"
git config user.email "eval@example.com"
git config commit.gpgsign false
mkdir -p src/billing src/reports
n=0
commit() {
  n=$((n + 1))
  when="$((1736154000 + n * 4 * 86400)) +0000"
  git add -A
  GIT_AUTHOR_DATE="$when" GIT_COMMITTER_DATE="$when" git commit -q -m "$1"
}
for i in 1 2 3 4 5 6; do
  printf 'export function total(items: number[]): number {\n  let sum = 0;\n  for (const item of items) {\n    if (item > %s) {\n      sum += item;\n    }\n  }\n  return sum;\n}\n' "$i" > src/billing/invoice.ts
  printf 'import { total } from "../billing/invoice";\nexport const summary = (items: number[]) => `total ${total(items)} v%s`;\n' "$i" > src/reports/summary.ts
  commit "Change invoice totals, step $i"
done
printf '\n// work in progress\n' >> src/billing/invoice.ts
