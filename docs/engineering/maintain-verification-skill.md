## What it does

`maintain-verification-skill` audits a project-local `verify-<app>` skill and its `features/` map against both the current source code (via parallel read-only subagents) and a live end-to-end execution session. It keeps verification instructions and feature maps accurate as routes, selectors, commands, or seed data evolve, without ever touching product code.

## When to reach for it

Run `/maintain-verification-skill` periodically or after major feature/UI/route refactors to catch verification drift before an agent hits broken selectors or stale startup steps.

## Common questions

**What happens if a mapped feature fails during the live pass?**

It never edits product code or weakens the journey to make it pass. If the app changed intentionally, it updates the feature map (`doc drift`). If the app is broken, it reports a `product regression` and stops as `blocked`.

**How is it different from `create-verification-skill`?**

`create-verification-skill` generates the initial `verify-<app>` skill and top 3–5 feature files. `maintain-verification-skill` audits and updates an existing one over time.

## It's working if

- Every feature in `features/README.md` has matching source citations and a live end-to-end run.
- Edits are strictly confined to `<skills-dir>/verify-<app>/`, and the run ends with a clear `clean`, `changed`, or `blocked` verdict.
