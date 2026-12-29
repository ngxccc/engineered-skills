---
name: writing-for-agents
description: Writing documents for agents. Use when creating or editing skills, or modifying AGENTS.md or CLAUDE.md.
category: productivity
status: stable
disable-model-invocation: true
---

# Writing for Agents

Rules for writing `SKILL.md`, `AGENTS.md`, `CLAUDE.md`, and pointer-referenced docs so agents follow the same process every run.

For frontmatter, invocation mode, and router mechanics, read [`references/SKILL-MECHANICS.md`](references/SKILL-MECHANICS.md).

## 1. Context pointers and budgets

1. **Context load** (always-loaded lines in `AGENTS.md` or skill `description`) spends tokens and attention every turn. Keep pointers short.
2. **Cognitive load** (which docs exist and when to open them) belongs to the human. Spend it only where human judgement matters.
3. **Front-load leading words** in every pointer so triggering fires reliably.
4. **One trigger per branch.** Collapse synonyms that rename the same branch.
5. **Cut identity the body already carries.**

## 2. Information hierarchy (progressive disclosure)

Place each piece on the lowest tier that still prevents variance:

1. **In-file step**, ordered actions the agent performs.
2. **In-file reference**, rules or definitions consulted on demand across all branches.
3. **Disclosed reference**, sibling file under `references/` behind a pointer, loaded only when a branch fires.

Keep a concept's definition, rules, and caveats co-located under one heading. Split by sequence across a subagent/handoff boundary only when later steps tempt the agent to rush earlier ones.

## 3. Steps, leading words, and pruning

1. **Checkable completion criteria:** End each phase with a binary `Done when` gate (e.g., "every modified caller verified") rather than vague bounds ("understanding reached").
2. **Leading words:** Reuse compact pretraining concepts (_red_, _tight_, _seam_, _tracer bullet_) consistently instead of repeating multi-word explanations.
3. **Positive framing:** State the target behavior ("write one-line rules") rather than negations ("don't write long paragraphs"). Pair unavoidable prohibitions with the positive alternative.
4. **Single source of truth:** Never restate `package.json` scripts, directory layouts, or `--help` output that the agent can inspect directly.
5. **Delete no-ops:** Cut any sentence that does not change agent behavior versus model defaults. Run `/unslop` on long prose docs.

## 4. Skill contract and trust graduation

When creating or revising a skill from observed work (a task explained twice), include four compact blocks:

- **When:** crisp trigger condition (event or request).
- **Steps:** ordered actions, pushing fixed steps into `scripts/` instead of prose.
- **Never:** hard boundaries (e.g., never guess missing data, ask first).
- **Proof:** observable evidence required before claiming done (test output, exit code, link, file, or screenshot).

Graduate trust in four steps before attaching a recurring schedule: **1. Watch** (run together once) -> **2. Correct** (fix on the spot) -> **3. Save** (turn the clean run into a skill) -> **4. Automate** (schedule only after one short command succeeds first try). Keep active skills lean; past ~100 skills, overlapping triggers degrade routing.

## When to skip

- Do not split a <40-line skill into `references/` files unless a branch carries heavy reference material most runs never touch.

## Done when

- Every rule is one concrete action or checkable criterion, with no prose bloat or duplicated environment facts.
- `bun run check-skills` passes.
