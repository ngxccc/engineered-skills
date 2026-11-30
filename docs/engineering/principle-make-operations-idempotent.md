## What it does

`principle-make-operations-idempotent` enforces rerun safety and crash recovery on state-mutating operations such as migrations, webhooks, background jobs, and CLI sync commands.

## When to reach for it

Model-invoked whenever writing or reviewing code that mutates databases, filesystems, or external APIs.

## Common questions

**How is rerun safety achieved?**

Read the actual current state, apply only the missing delta, clean up stale locks or partial artifacts, and use idempotency keys or atomic upserts at external boundaries.

**How should it be tested?**

Run the operation twice in a row and verify the second run converges cleanly without duplicate side effects.

## It's working if

- Running a migration, job, or CLI sync twice produces the same final state with no errors.
- Interrupted runs leave recoverable state that the next run cleans up automatically.
