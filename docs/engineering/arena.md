## What it does

`arena` runs 2 to 3 parallel subagents in isolated `branch` workspaces with distinct design constraints, scores their outputs criterion-by-criterion against an explicit 3–6 point rubric, picks one winning base, grafts the strongest ideas from losing candidates onto that base, and verifies the result with tests.

## When to reach for it

Use `/arena` (or let `/architect` / `/improve-codebase-architecture` invoke it) when a non-trivial interface, module boundary, or refactor risks locking into a weak first draft.

## Common questions

**How is `arena` different from `architect`?**

`architect` is the design discipline and vocabulary for sketching two shapes and checking state ownership. `arena` is the parallel execution loop that spawns isolated candidates, scores them against a rubric, and grafts the best pieces into one verified base.

**Does it require specific proprietary models?**

No. It runs model-agnostically using your harness's subagent tool with `branch` workspaces.

## It's working if

- A 3–6 criterion rubric was defined before spawning candidates.
- One base candidate was chosen by rubric score, losing strengths were selectively grafted, and typecheck/lint/tests pass.
