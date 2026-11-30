---
trigger_keywords: qa-audit, qa-test, user-pov-test, e2e-qa, bug-report
name: qa-audit
description: "Spawn a fresh read-only QA subagent to run verify-<app> end-to-end like a real user, vet performance with /benchmark-checklist, and draft deduplicated bug reports on failures. Use for /qa-audit or after implementing a feature."
disable-model-invocation: true
category: engineering
status: stable
---

# QA audit

Run an independent QA pass against the running app with the project `verify-<app>` skill. Classify each failure as doc drift or a product bug.

## Strict edit scope

- Never edit product code during a QA audit.
- Save evidence only in the verification directory named by `verify-<app>`.
- Never open a GitHub issue without explicit user confirmation.

## 1. Check the verification skill

Locate `verify-<app>/SKILL.md` and its `features/` directory under `.agents/skills/`, `.claude/skills/`, or `.cursor/skills/`.

- If `verify-<app>/SKILL.md` is missing, stop and tell the user to run `/create-verification-skill` first.
- For desktop or system apps, verify that `verify-<app>` uses stable handles such as Electron or WebView CDP, CLI PTY or tmux, IPC, HTTP, or AT-SPI accessibility. If a native GUI has no programmatic handle and relies on blind screen coordinates, stop and report that gap instead of guessing pass or fail.

## 2. Dispatch a fresh QA subagent

Spawn a fresh subagent using `invoke_subagent` with `Model: "inherit"` and `Workspace: "inherit"` so it has no memory of writing the code. Pass the target features or `features/README.md`, the path to `verify-<app>/SKILL.md`, and whether to measure performance.

Instruct the subagent to run these steps in order:

1. Run `Launch` and `Doctor`.
2. Drive each scoped journey with `Drive`, checking visible output and side effects such as database rows, files, exit codes, and logs.
3. If performance measurement was requested, run `/benchmark-checklist` before reporting any latency or throughput number.
4. Run `Cleanup` and confirm that proof artifacts remain on disk after teardown.

## 3. Classify and report

Report one verdict per tested journey:

- `PASS`: cite exact commands run, observed behavior, and surviving evidence file paths.
- `DOC DRIFT`: the app changed intentionally and `verify-<app>` selectors, routes, or preconditions are stale. Recommend `/maintain-verification-skill`.
- `BUG`: reproducible failure on current app behavior with surviving evidence.

## 4. Draft bug report on BUG

For each confirmed `BUG`:

1. Search open issues with `gh issue list --state open --search "<keywords>"` to avoid duplicates.
2. Draft the report against `.github/ISSUE_TEMPLATE/bug_report.yml`, strip any secrets or customer PII, and run `/unslop` on the draft.
3. Show the draft and wait for user confirmation before running `gh issue create`.
