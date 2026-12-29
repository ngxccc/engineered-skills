# Interrogate

## What it does

`/interrogate` runs an adversarial stress test against a diff, migration, or design doc by dispatching independent read-only challengers across targeted attack angles (edge cases, concurrency/recovery, broken assumptions, security). Modeled on `pstack`'s `interrogate` skill, it keeps only findings backed by execution proof or exact code traces.

## When to reach for it

- High-risk PRs involving auth, billing, locks, queues, retries, or destructive migrations.
- Designs you want torn apart before committing to implementation.
- Whenever standard `code-review` looks clean and you want a fresh adversarial lens.

## Common questions

**How is it different from `code-review`?**

`code-review` checks two fixed axes: repository standards and spec fidelity. `/interrogate` tries to break the code or design outright using independent adversarial angles and filters out every speculative claim lacking repro evidence.

**Does it edit code?**

No. It runs read-only subagents and returns ranked findings with exact evidence and smallest root-cause fixes.

## It's working if

- Challengers start cold without seeing the author's reasoning.
- Every surviving finding includes a concrete repro, test failure, or line-level execution trace.
- Speculative claims without evidence are explicitly dropped rather than padded into the report.
