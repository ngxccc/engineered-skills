---
trigger_keywords: brain-memory, brain, reflect, ruminate, meditate, persistent-memory, vault
name: brain-memory
description: Maintain a persistent Markdown memory vault (brain/ + index.md) across agent sessions, modeled on poteto/brainmaxxing. Supports recall, reflect (end-of-session capture), ruminate (mine past history), and meditate (audit, prune, and resolve contradictions).
category: engineering
status: stable
---

# Brain Memory

Keep durable cross-session lessons in plain Markdown under `brain/` (compatible with Obsidian and git history), indexed by `brain/index.md`.

## When

- **Recall:** at the start of non-trivial work in a repo that has `brain/index.md`.
- **Reflect:** at the end of a session or right after correcting an agent mistake.
- **Ruminate:** periodically (weekly/monthly) to mine past session logs or git history for recurring corrections.
- **Meditate:** after notes accumulate, to prune stale entries, spot contradictions, and promote repeat rules into lint/CI checks or skills.

## Layout

```text
brain/
  index.md        # Auto-generated map (read first, every note reachable here)
  principles/     # Stable engineering rules and preferences
  codebase/       # Architecture notes stamped with date + commit hash
  lessons/        # Recurring mistakes and verified root-cause fixes
  plans/          # Phased multi-file plans grounded in stored principles
```

## Steps

### Recall (read first)

Read `brain/index.md`, then open only the 1 to 3 linked notes relevant to the current task. Treat `codebase/` claims as snapshots: verify against real code if the recorded commit hash is old.

### Reflect (capture new lessons)

1. Scan the current session for surprises, user corrections, hidden invariants, or failed assumptions.
2. Skip facts derivable directly from code, `--help`, or git log. Keep only lessons that change future behavior.
3. Write or update one atomic Markdown note under `brain/lessons/`, `brain/codebase/`, or `brain/principles/`. Stamp code facts with `As of <repo>@<sha> (<YYYY-MM-DD>)`.
4. Rebuild the index:

   ```bash
   node <skill-dir>/scripts/rebuild-brain-index.mjs brain
   ```

### Ruminate (mine past history)

Scan recent git commits, PR review comments, or session logs for corrections that happened twice without being recorded. Draft candidate notes in `brain/lessons/` and ask the user before saving preferences.

### Meditate (audit and prune)

1. Run `node <skill-dir>/scripts/rebuild-brain-index.mjs brain --check` to confirm every note is indexed.
2. Flag stale `codebase/` snapshots, duplicate notes, and contradictions with active `SKILL.md` or `docs/standards/` files.
3. Promote any mechanical repeat mistake out of `brain/` into a deterministic lint rule, type constraint, or test (hand off to `/retro`).
4. Remove pruned notes only after user approval, then rebuild `brain/index.md`.

## Never

- Never store secrets, tokens, or raw chat transcripts in `brain/`.
- Never leave orphan `.md` files unreachable from `brain/index.md`.
- Never treat an undated claim in `brain/codebase/` as current truth without checking source code.

## Proof

- Exact output from `rebuild-brain-index.mjs brain` (or `--check` exit code `0`).
- Links to every note added, updated, or proposed for pruning.
