---
name: implement
description: "Implement a spec, ticket, or request in this repository. Use when asked to build a feature, fix a bug, refactor, or otherwise change behavior."
disable-model-invocation: true
category: engineering
status: stable
---

# Implement

Turn a ticket, spec, or request into reviewed, verified code.

If the user passes a ticket reference, fetch it from the issue tracker and state its title before starting. If the reference is ambiguous, ask.

## 1. Standards gate

Read the repository's standards before writing code, tests, or commit messages. Start at `AGENTS.md` and follow its map from the planned change to the standard that governs it. When no map exists, read every file under `docs/standards/`.

Done when you can name each standard that binds this change and the rule it imposes. Read the glossary entry point (`GLOSSARY.md` or `GLOSSARY-MAP.md`) and the ADRs for the affected area in the same pass.

## 2. Slice

Work one vertical slice at a time: failing test at the public seam, minimal code, refactor. Test observable behavior, not internal call order.

- Read [../principle-make-operations-idempotent/SKILL.md](../principle-make-operations-idempotent/SKILL.md) for any state-mutating migration, job, webhook, or CLI sync.
- Read [../principle-build-the-lever/SKILL.md](../principle-build-the-lever/SKILL.md) before repeating edits, migrations, or checks across multiple units.

Done when every acceptance criterion has a test that fails without the change.

## 3. Verify & Unslop

Run typechecking, linting, and the touched test files continuously; run the full suite once before review.

- **Strip comment slop:** run `/no-comments` on the changed files to remove narrative/excuse comments and unverified lint/type suppressions.
- **App-level proof:** if the repository has a project-local `verify-<app>` skill (from `/create-verification-skill`), run it end-to-end against the affected user journey and capture surviving evidence.
- **Blast radius:** if shared interfaces, schemas, or contracts changed, run `/blast-radius` to prove callers and invariants on real code.

Done when the repository's own gates pass from a clean state, including build, generated contracts, and app verification where present. Report a failing gate instead of routing around it.

## 4. Review

Run `/code-review` (spawning fresh `Standards` and `Spec` subagents) before committing.

Do not advance to `## 5. Commit` until you report both verdicts (`Standards` and `Spec`) and fix or record every finding.

## 5. Commit

Format atomic Conventional Commits through `/git-flow`, one logical change per commit.

Done when each commit stands on its own and the branch is ready for review.
