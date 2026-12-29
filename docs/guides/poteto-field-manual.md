# Poteto / Lauren Tan Field Manual (Synthesized for `engineered-skills`)

A compact reference synthesizing Lauren Tan (`@poteto`)'s published frameworks from `poteto.fyi`, `cursor/plugins/pstack`, Grok Bot interviews (Peter Yang, Matt Palmer, AI Engineer, Latent Space), and her 5-layer Software Factory repos, mapped directly to the skills in this repository.

## Core Mental Models

### 1. Code Is Memory & The Inverted Trust Pyramid

Agents do not guess good architecture from prose; they copy the nearest code in the repository. Invest trust from the widest, cheapest, most deterministic layer upward:

1. **Architecture & Static Constraints (widest, cheapest):** single state owner, strict types, module boundaries, custom lint/compiler rules (e.g. React Compiler). Every review comment given twice becomes a check.
2. **Automated Verification:** unit/integration tests, property-based tests (`fast-check`, `Hypothesis`, Go `rapid`, Rust `proptest`), autonomous UI exploration (`@antithesishq/bombadil`), and `verify-<app>` harnesses.
3. **Formal Verification (small risky core):** TLA+ for distributed/concurrent protocols; Lean 4 for pure algorithms and invariants.
4. **Human Review (narrowest, most expensive):** reserve human attention for product taste, security, and novel trade-offs.

### 2. Deepcoding vs Vibecoding

Vibecoding throws a vague sketch at an agent and patches chaos later. **Deepcoding** front-loads high-signal vocabulary, intent confirmation, and hard verification floors _before_ writing code so the model does not burn tokens exploring dead ends or mimicking bad patterns.

Use **`reframe`** to borrow exact terminology from neighboring fields and sharpen modest prompts into deeper goals on the same scope with a strict verification floor.

### 3. High Output Management for Agents

Adapted from Andrew S. Grove's _High Output Management_:

- **Verification is the limiting step** (the breakfast factory bottleneck). Scaling code generation without scaling verification produces bugs faster.
- **High-leverage actions:** building a deterministic script, lint rule, or `verify-<app>` harness multiplies every future agent run.
- **1 chief of staff + few specialists beats a crowd:** keep one coordinator and reuse narrow specialists that recur weekly or need separate tools.

## The 12 Grok Bot Operating Rules

| #   | Rule                                                               | Mapped Mechanism in This Repo                                                                                                                                 |
| :-- | :----------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 01  | Few good bots beat a crowd                                         | [`/chief-of-staff`](../../skills/chief-of-staff/SKILL.md), [`/agent-audit`](../../skills/agent-audit/SKILL.md)                                                |
| 02  | Restate Goal, Problem, Limits before working                       | [`skill-router`](../../skills/skill-router/SKILL.md), [`/chief-of-staff`](../../skills/chief-of-staff/SKILL.md) Phase 0                                       |
| 03  | Bots write their own skills (`when` / `steps` / `never` / `proof`) | [`writing-for-agents`](../../skills/writing-for-agents/SKILL.md)                                                                                              |
| 04  | Skills live in Git, not chat history                               | This repository + [`/agent-audit`](../../skills/agent-audit/SKILL.md)                                                                                         |
| 05  | Earn trust in 4 steps: Watch -> Correct -> Save -> Automate        | [`writing-for-agents`](../../skills/writing-for-agents/SKILL.md), [`/retro`](../../skills/retro/SKILL.md)                                                     |
| 06  | Wake on events, not timers (with noise filtering)                  | [`/agent-audit`](../../skills/agent-audit/SKILL.md)                                                                                                           |
| 07  | Hourly is the timer ceiling                                        | `skills/agent-audit/scripts/audit-agent-setup.mjs`                                                                                                            |
| 08  | Fresh context for recurring work                                   | [`/chief-of-staff`](../../skills/chief-of-staff/SKILL.md), [`ask-skills`](../../skills/ask-skills/references/PHASE-BOUNDARIES.md)                             |
| 09  | Fixed steps become code/scripts                                    | [`repo-readiness`](../../skills/repo-readiness/SKILL.md), [`/principle-build-the-lever`](../../skills/principle-build-the-lever/SKILL.md)                     |
| 10  | Remove mistakes where they start (root cause)                      | [`/retro`](../../skills/retro/SKILL.md), [`diagnosing-bugs`](../../skills/diagnosing-bugs/SKILL.md)                                                           |
| 11  | One bot checks all the others                                      | [`/agent-audit`](../../skills/agent-audit/SKILL.md)                                                                                                           |
| 12  | Done requires proof (output, exit code, link, file, screenshot)    | [`principle-prove-it-works`](../../skills/principle-prove-it-works/SKILL.md), [`/create-verification-skill`](../../skills/create-verification-skill/SKILL.md) |

## The 5-Layer Software Factory & Build Order

Build from the bottom up before running parallel agents:

1. Turn repeat mistakes into lint/type/architecture rules ([`repo-readiness`](../../skills/repo-readiness/SKILL.md), [`/setup-repo`](../../skills/setup-repo/SKILL.md), [`/setup-ts-deep-modules`](../../skills/setup-ts-deep-modules/SKILL.md)).
2. Delete dead and legacy paths so agents stop copying them ([`/principle-subtract-before-you-add`](../../skills/principle-subtract-before-you-add/SKILL.md), [`/principle-migrate-callers-then-delete-legacy-apis`](../../skills/principle-migrate-callers-then-delete-legacy-apis/SKILL.md)).
3. Train one agent to verify its own work ([`/create-verification-skill`](../../skills/create-verification-skill/SKILL.md), [`/qa-audit`](../../skills/qa-audit/SKILL.md), [`property-testing`](../../skills/property-testing/SKILL.md)).
4. Only then fan out across isolated worktrees (`Auto`, `Supervised`, or `Manual` merge modes, as in `poteto/noodle`).

| Layer                         | Primary Repos                                                                        | Skills in This Repo                                                                                                                                                                                                                                                                                   |
| :---------------------------- | :----------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **1. Intent & Understanding** | `cursor/plugins/pstack`, `poteto/how`                                                | [`skill-router`](../../skills/skill-router/SKILL.md), [`reframe`](../../skills/reframe/SKILL.md), [`how`](../../skills/how/SKILL.md), [`/grill-with-docs`](../../skills/grill-with-docs/SKILL.md), [`architect`](../../skills/architect/SKILL.md)                                                     |
| **2. Orchestration & Memory** | `poteto/noodle`, `poteto/brainmaxxing`                                               | [`/chief-of-staff`](../../skills/chief-of-staff/SKILL.md), [`/implement-spec`](../../skills/implement-spec/SKILL.md), [`brain-memory`](../../skills/brain-memory/SKILL.md), [`/agent-audit`](../../skills/agent-audit/SKILL.md)                                                                       |
| **3. Codebase Control**       | `facebook/react` compiler, strict linters                                            | [`repo-readiness`](../../skills/repo-readiness/SKILL.md), [`/setup-repo`](../../skills/setup-repo/SKILL.md), [`/setup-ts-deep-modules`](../../skills/setup-ts-deep-modules/SKILL.md), [`typescript-best-practices`](../../skills/typescript-best-practices/SKILL.md)                                  |
| **4. No Proof, No Merge**     | `poteto/verification-skill-example`, `microsoft/playwright`, `antithesishq/bombadil` | [`/create-verification-skill`](../../skills/create-verification-skill/SKILL.md), [`/qa-audit`](../../skills/qa-audit/SKILL.md), [`property-testing`](../../skills/property-testing/SKILL.md), [`/interrogate`](../../skills/interrogate/SKILL.md), [`code-review`](../../skills/code-review/SKILL.md) |
| **5. Mathematical Proof**     | `tlaplus/tlaplus`, `leanprover/lean4`                                                | [`formal-verify`](../../skills/formal-verify/SKILL.md)                                                                                                                                                                                                                                                |

## All 7 `pstack` Principles Mapped

- [`principle-prove-it-works`](../../skills/principle-prove-it-works/SKILL.md): inspect real artifacts, reject proxies.
- [`principle-explain-the-number`](../../skills/principle-explain-the-number/SKILL.md): name the limiting factor and prove real work before trusting metrics.
- [`principle-sequence-verifiable-units`](../../skills/principle-sequence-verifiable-units/SKILL.md): keep every step/commit independently green.
- [`/principle-build-the-lever`](../../skills/principle-build-the-lever/SKILL.md): build the smallest deterministic script or check instead of repeating by hand.
- [`/principle-make-operations-idempotent`](../../skills/principle-make-operations-idempotent/SKILL.md): make commands and retries crash-safe.
- [`/principle-migrate-callers-then-delete-legacy-apis`](../../skills/principle-migrate-callers-then-delete-legacy-apis/SKILL.md): migrate callers and delete legacy paths in one wave.
- [`/principle-subtract-before-you-add`](../../skills/principle-subtract-before-you-add/SKILL.md): remove dead paths before adding abstractions.

## Deliberate Skips (Avoiding Skill Sprawl)

Per the ~100-skill context ceiling, we did **not** add duplicate skills for workflows already covered:

- `automate-me` -> covered by [`brain-memory`](../../skills/brain-memory/SKILL.md) (`ruminate`), [`writing-for-agents`](../../skills/writing-for-agents/SKILL.md), and [`/agent-audit`](../../skills/agent-audit/SKILL.md).
- `why` -> folded into [`how`](../../skills/how/SKILL.md) as `why` mode.
- `sharpen` -> folded into [`reframe`](../../skills/reframe/SKILL.md).
- External runners/checkers (`noodle`, `playwright`, `bombadil`, `tlc`, `lean4`, React Compiler) -> wired as external tools rather than reimplemented inside prompt skills.

## Primary Sources

- `https://poteto.fyi/` (field manual, prompts, articles, interviews)
- `https://github.com/cursor/plugins/tree/main/pstack`
- `https://github.com/poteto/how`
- `https://github.com/poteto/noodle`
- `https://github.com/poteto/brainmaxxing`
- `https://github.com/poteto/verification-skill-example`
- `https://github.com/antithesishq/bombadil`
- `https://github.com/tlaplus/tlaplus`
- `https://github.com/leanprover/lean4`
