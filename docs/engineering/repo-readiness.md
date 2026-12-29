# Repo Readiness

## What it does

`repo-readiness` audits whether a repository has the foundational guardrails an AI agent needs to work safely and cheaply: strict typechecking, linting and formatting, module-boundary rules, automated unit/integration tests, E2E and `verify-<app>` harnesses, CI/CD gates, pre-commit hooks, concise `AGENTS.md`/`docs/standards/` pointers, lockfiles, and `.env` hygiene.

It ships a zero-dependency script (`scripts/check-readiness.mjs`) that scans the repository in milliseconds and outputs a scored table (`READY`, `READY_WITH_WARNINGS`, or `NOT_READY`) with exact file evidence and the skill to invoke for each gap.

## When to reach for it

- Starting agent work in a new or inherited codebase.
- Checking whether strict lint, tests, E2E, or CI/CD are actually wired before delegating multi-ticket builds.
- Confirming setup completeness after running `/setup-repo`, `/setup-ts-deep-modules`, or `/create-verification-skill`.

## Common questions

**How is it different from `/setup-repo`?**

`/setup-repo` is an interactive wizard that writes `docs/standards/*.md`, `AGENTS.md` pointers, and `GLOSSARY.md`. `repo-readiness` is a read-only audit that checks both those docs and the deterministic engineering gates (types, lint, boundaries, tests, E2E, CI/CD, hooks, lockfile, `.env` hygiene), then points you to the right skill for each missing piece.

**Does it edit my project?**

No. It runs read-only checks and reports gaps with recommended fix skills. Remediation happens only when you ask to run the suggested skill.

**Which stacks does the script detect?**

TypeScript, JavaScript, Go, Python, and Rust. It also inspects `.github/workflows/`, `.gitlab-ci.yml`, `.circleci/config.yml`, `Jenkinsfile`, and `verify-<app>` directories across `.claude/skills/`, `.agents/skills/`, `.omp/skills/`, and `skills/`.

## It's working if

- `node scripts/check-readiness.mjs <repo>` finishes in under a second with exit code `0` (`READY` / `READY_WITH_WARNINGS`) or `1` (`NOT_READY`).
- Every reported `FAIL` or `WARN` cites a concrete path (or `none`) and names the exact skill that fixes it.
- No files in the target repository are modified during the audit.
