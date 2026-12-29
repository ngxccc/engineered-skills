---
trigger_keywords: repo-readiness, readiness-check, audit-setup, lint-strict, ci-check, e2e-check
name: repo-readiness
description: Audit whether a repo meets baseline engineering and AI-agent readiness (strict types, lint/format/boundaries, automated tests, E2E and verify-<app>, CI/CD gates, pre-commit hooks, AGENTS.md/standards, lockfile and env hygiene) using a deterministic script.
category: engineering
status: stable
---

# Repo Readiness

Check a repository's initial engineering setup with code, not guesswork. Run the deterministic audit script first so token spend stays near zero, then map every `FAIL` and `WARN` to the exact skill that fixes it.

## When

- Before onboarding an AI agent onto a new or inherited repo.
- When asked "is this repo ready?", "does it have strict lint, tests, e2e, CI/CD?", or "audit project setup".
- After scaffolding with `/setup-repo` or `/create-verification-skill` to verify exit codes.

## Steps

1. **Run the deterministic checker** (zero LLM file-crawling first):

   ```bash
   node <skill-dir>/scripts/check-readiness.mjs <repo-path>
   ```

   Pass `--json` for machine-readable output or `--strict` to fail on warnings too.

2. **Spot-check what static presence cannot prove.** Read only the flagged configs (never the whole repo):
   - **Lint strictness:** Confirm rules run at `error` severity and actually ban unsafe patterns (e.g., `any`, unapproved suppressions, bare `TODO`).
   - **CI gates:** Confirm workflow triggers include `pull_request` and `push` to the default branch and fail fast on lint/typecheck/test.
   - **Test truth:** Run the repo's real check command when safe (or report the exact command you could not run) so `PASS` reflects working checks, not dead scripts.

3. **Report a compact scorecard.** Show:
   - Score (`/100`), verdict (`READY`, `READY_WITH_WARNINGS`, `NOT_READY`), and detected stack(s).
   - Every `FAIL` and `WARN` with its exact file evidence and **fix skill**.
   - Ordered remediation plan (fix in this order: deterministic checks -> tests/E2E -> CI -> docs/standards).

4. **Hand off, do not silently rewrite the repo.** Recommend the user-invoked skills (`/setup-repo`, `/setup-ts-deep-modules`, `/create-verification-skill`, `/qa-audit`) or invoke model-invoked skills (`typescript-best-practices`, `tdd`, `security-audit`, `writing-for-agents`) only when the user asks you to fix the gaps.

## Never

- Never guess that CI or tests pass just because config files exist; report unexecuted checks as unverified.
- Never claim `READY` while any `FAIL` item remains.
- Never modify repo configs or delete files during a read-only readiness audit.

## Proof

- Exact stdout scorecard (or `--json` output) from `check-readiness.mjs` including exit code.
- If you verified a check command live, include the command and pass/fail exit status.
