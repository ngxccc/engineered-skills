# Prove It Works

## What it does

`principle-prove-it-works` enforces direct artifact verification before claiming any task is done. Ported from `pstack`, it rejects weak proxies (timestamps, cached builds, self-reports, or "it compiles") in favor of running the real path and inspecting real outputs and side effects.

## When to reach for it

- Closing out any implementation, bug fix, migration, or config change.
- Auditing claims like "build passed" or "dry-run looks safe" where a proxy may hide real failures.

## Common questions

**How is it different from `/qa-audit` or `create-verification-skill`?**

Those are full verification workflows for an app. This is the compact principle reminding agents during any task to verify real artifacts directly and state unverified gaps honestly.

## It's working if

- Completion messages cite the exact command, exit code, and observed artifact or side effect.
- Unexecuted checks are labeled unverified instead of assumed green.
