# Skill Router

## What it does

`skill-router` is a model-invoked dispatcher that maps any incoming request to the right skill or short workflow chain in this repository. Unlike `/ask-skills` (which is user-invoked only), agents can pull in `skill-router` automatically whenever the task does not already name a skill.

It combines a compact routing matrix with four operating rules: restate intent (Goal, Problem, Limits) when ambiguous, run deterministic scripts before manual file crawling, respect model-invoked vs user-invoked boundaries, and require observable proof before marking work done.

## When to reach for it

- Starting a non-trivial task when you do not want to remember exact skill names.
- Handing an agent a broad request ("check this repo and fix what is missing") that spans setup, testing, review, and verification.
- Keeping agent context tight by loading only the 1 to 2 skills that match the active step.

## Common questions

**How is it different from `/ask-skills`?**

`/ask-skills` is a user-invoked map explaining the full idea-to-ship flow and phase boundaries to a human. `skill-router` is a model-invoked dispatch table the agent can trigger automatically to pick the next step, run scripts first, and hand off cleanly to user-invoked commands when a human gate applies.

**Can it invoke user-invoked skills behind my back?**

No. It runs model-invoked skills directly and recommends user-invoked skills as `/<skill>` with the exact context handoff so you keep control of human gates.

**Will it bloat my context window?**

No. The routing table holds one line per branch and points to each skill only when selected.

## It's working if

- Ambiguous multi-step requests open with a brief Goal / Problem / Limits confirmation instead of guessing.
- The agent selects the smallest fitting skill and runs helper scripts before reading large directories.
- Final handoffs cite observable proof (command output, exit code, file path, or test result) rather than bare claims.
