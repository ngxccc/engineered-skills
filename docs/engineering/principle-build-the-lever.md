## What it does

`principle-build-the-lever` tells agents to do the first unit manually, then build the smallest deterministic script, codemod, or generator to complete and verify repeated changes instead of editing every unit by hand or fanning out subagents.

## When to reach for it

Model-invoked whenever a migration, refactor, or verification check repeats across multiple files or items.

## Common questions

**Why do the first unit by hand first?**

Doing one unit manually locks down the exact recipe and edge cases so the script does not encode a broken assumption across 50 files.

**Does this mean building a reusable framework?**

No. Build the smallest script that solves the current task safely with `--dry-run` or idempotent reruns.

## It's working if

- Repeated changes are applied by one small, inspectable script rather than manual edits across N files.
- Re-running the script on the first hand-done unit produces the same output.
