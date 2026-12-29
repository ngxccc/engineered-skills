---
trigger_keywords: skill-router, dispatch, which-skill, orchestrate, auto-route
name: skill-router
description: Automatically classify a user request and route it to the right skill or workflow, honoring model-invoked vs user-invoked boundaries, intent restatement, script-first execution, and proof-before-done gates.
category: engineering
status: stable
---

# Skill Router

Pick the smallest skill (or ordered chain) that fits the request before acting. Run deterministic scripts before LLM exploration, isolate repeat or heavy work into subagents, and require proof before calling a task done.

## When

- At the start of any non-trivial engineering request when the best skill is not explicitly named.
- When a request spans multiple phases (setup -> design -> build -> verify -> review -> ship).
- When unsure whether to act directly, delegate to a subagent, or recommend a user-invoked `/<skill>`.

## Steps

### 1. Restate intent when ambiguous (3-line gate)

Before starting multi-step or irreversible work, confirm these three points in plain words (skip for trivial single-command requests):

- **Goal:** observable end state, not implementation steps.
- **Problem:** why this request exists.
- **Limits:** what must not be touched or decided silently.

Wait for confirmation only if guessing wrong would waste significant effort or mutate shared state.

### 2. Route with the task matrix

Match the request to the first fitting row. Never load unrelated skills.

| Situation                                                                             | Primary Skill                                                  | Mode          | Follow-up                                                             |
| :------------------------------------------------------------------------------------ | :------------------------------------------------------------- | :------------ | :-------------------------------------------------------------------- |
| Check if repo setup meets baseline (lint strict, tests, E2E, CI/CD, hooks, standards) | `repo-readiness`                                               | model-invoked | `/setup-repo`, `/setup-ts-deep-modules`, `/create-verification-skill` |
| Reframe fuzzy request or sharpen a modest prompt with a verification floor            | `reframe`                                                      | model-invoked | `architect`, `/grill-with-docs`                                       |
| Understand how a subsystem works, why it exists, or critique its design               | `how`                                                          | model-invoked | `architect`, `tdd`                                                    |
| Recall, reflect, ruminate, or meditate persistent `brain/` memory                     | `brain-memory`                                                 | model-invoked | `/retro`                                                              |
| Configure issue tracker, `docs/standards/`, `GLOSSARY.md`                             | `/setup-repo`                                                  | user-invoked  | `repo-readiness`                                                      |
| Enforce TS deep-module boundaries                                                     | `/setup-ts-deep-modules`                                       | user-invoked  | `repo-readiness`                                                      |
| Unclear idea inside a repo                                                            | `/grill-with-docs`                                             | user-invoked  | `/to-spec` -> `/to-tickets`                                           |
| Unclear idea with no repo                                                             | `grilling`                                                     | model-invoked | none                                                                  |
| Huge multi-session greenfield effort                                                  | `/wayfinder`                                                   | user-invoked  | `/to-spec` -> `/to-tickets`                                           |
| Design question needs runnable proof                                                  | `prototype`                                                    | leaf          | return answer to idea thread                                          |
| External docs or primary-source lookup                                                | `research`                                                     | leaf          | feed cited file into design                                           |
| Module shape, types, seams before coding                                              | `architect`                                                    | leaf          | `tdd` / `/implement`                                                  |
| Single concrete feature or bug fix test-first                                         | `tdd`                                                          | model-invoked | `no-comments` -> `code-review`                                        |
| Multi-ticket spec build                                                               | `/implement-spec`                                              | user-invoked  | `/qa-audit` -> `git-flow`                                             |
| Single ticket or direct build request                                                 | `/implement`                                                   | user-invoked  | `no-comments` -> `code-review`                                        |
| Hard bug, flake, regression, slowdown                                                 | `diagnosing-bugs`                                              | model-invoked | `/retro` if seam is missing                                           |
| Vet perf benchmark numbers                                                            | `/benchmark-checklist`                                         | user-invoked  | `diagnosing-bugs`                                                     |
| Create or maintain `verify-<app>` E2E skill                                           | `/create-verification-skill` or `/maintain-verification-skill` | user-invoked  | `/qa-audit`                                                           |
| End-to-end read-only QA pass                                                          | `/qa-audit`                                                    | user-invoked  | fix via `diagnosing-bugs` or `tdd`                                    |
| Property-based tests or Bombadil autonomous UI exploration                            | `property-testing`                                             | leaf          | `/qa-audit`, `formal-verify`                                          |
| Formal verification (TLA+ distributed protocols, Lean 4 proofs)                       | `formal-verify`                                                | leaf          | `tdd`, `blast-radius`                                                 |
| Diff review, risky shared contract, security                                          | `code-review`, `blast-radius` (leaf), `security-audit`         | model-invoked | `git-flow`                                                            |
| Adversarial stress test ("tear this apart", "find blind spots") with repro evidence   | `/interrogate`                                                 | user-invoked  | fix via `diagnosing-bugs` or `tdd`                                    |
| Comment slop or unverified suppressions                                               | `no-comments`                                                  | leaf          | `code-review`                                                         |
| Branch, commit, PR formatting                                                         | `git-flow`                                                     | model-invoked | `unslop`                                                              |
| Prose cleanup (docs, specs, PRs, commits)                                             | `unslop`                                                       | leaf          | none                                                                  |
| Architecture deepening survey                                                         | `/improve-codebase-architecture`                               | user-invoked  | `/grill-with-docs`                                                    |
| Full delegated idea-to-PR pipeline                                                    | `/chief-of-staff`                                              | user-invoked  | `/agent-audit` periodically                                           |
| Audit bots, skills, cron timers, token waste                                          | `/agent-audit`                                                 | user-invoked  | `writing-for-agents`, `/retro`                                        |
| Post-session environment improvement                                                  | `/retro`                                                       | user-invoked  | `principle-build-the-lever`                                           |
| Create/edit skills or `AGENTS.md`                                                     | `writing-for-agents`                                           | leaf          | `bun run check-skills`                                                |
| Strict TypeScript rules                                                               | `typescript-best-practices`                                    | model-invoked | `code-review`                                                         |
| Steps only a human can perform (secrets, dashboards)                                  | `wizard`                                                       | leaf          | none                                                                  |

### 3. Respect invocation boundaries

- **Model-invoked skills (`13`):** active in `<skills>`; read their `SKILL.md` and run directly.
- **Leaf skills (`disable-model-invocation: true`, no human gate):** read `../<name>/SKILL.md` relative to this file when a row above matches (includes `architect`, `blast-radius`, `docs`, `domain-modeling`, `formal-verify`, `no-comments`, `principle-*`, `property-testing`, `prototype`, `research`, `unslop`, `wizard`, `writing-atomic-notes`, `writing-flashcards`, `writing-for-agents`).
- **User-invoked gates (`/<skill>`):** recommend the exact command, state why it fits in one sentence, and include the minimal context handoff (file paths, flags, or script output). Never silently pretend to run a user-only human gate.

### 4. Enforce token and proof discipline

- **Script over prose:** if a deterministic helper script exists (e.g., `check-readiness.mjs`, `audit-agent-setup.mjs`, `verify-setup.mjs`), run it before reading files manually.
- **Fresh context for repeat work:** dispatch heavy exploration, review, or QA to a dedicated subagent rather than bloating the main thread.
- **Done requires proof:** report observable evidence (file path, command + exit code, test output, link, or screenshot) before declaring completion.

## Never

- Never load or summarize more than 2–3 skills at once.
- Never bypass `/grill-with-docs`, `/chief-of-staff` Plan Gate, or user-invoked confirmation steps without explicit user instruction.
- Never claim a task succeeded without concrete proof output.

## Proof

- Named skill(s) selected with one-line rationale matching the request.
- Exact command, file path, test output, or handoff prompt executed or recommended.
