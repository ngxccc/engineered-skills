## What it does

`no-comments` audits a git diff or target path before code review and strips ~99% of inline comments, dead commented-out code, AI-narration banners, and unverified linter/typechecker suppressions (`eslint-disable`, `@ts-ignore`, `# type: ignore`, `// nolint`).

Instead of allowing comments to serve as an escape hatch for brittle workarounds, it forces the underlying code to be self-explanatory, properly typed, or guarded by deterministic checks—preserving only public contract docstrings, verified load-bearing constraint warnings, and ticket-linked `TODO(id)` items.

## When to reach for it

Run `/no-comments` (or let `/implement` / `/implement-spec` invoke it automatically) right before `/code-review`, or whenever a branch has accumulated explanatory comment slop and lint suppressions.

## Common questions

**Does it delete docstrings and valid `TODO`s?**

No. Public contract docstrings carrying non-obvious invariants, verified load-bearing constraint warnings, and `TODO(<ticket-id>)` comments tied to a real issue are preserved. Bare `TODO`s, echoing comments, and excuse comments are removed.

**What happens when a suppression (`@ts-ignore`, `eslint-disable`) is removed?**

The underlying type or lint error is fixed directly. A suppression survives only if there is verifiable proof of an external or compiler limitation that types cannot express.

## It's working if

- Scoped files contain zero echoing, narrative, dead-code, or workaround-excuse comments.
- All unverified lint/type suppressions in the diff are removed and resolved in code.
- Typecheck, lint, and tests pass cleanly after cleanup.
