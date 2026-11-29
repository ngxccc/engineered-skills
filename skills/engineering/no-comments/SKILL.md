---
trigger_keywords: no-comments, comment-cleanup, lint-suppressions
name: no-comments
description: "Strip ~99% of code comments, dead commented-out blocks, and unverified lint/type suppressions from a diff or target path before review. Use before /code-review, when cleaning up AI-generated slop, or when comments excuse brittle workarounds."
---

# No Comments (`no-comments`)

Delete ~99% of comments and audit suppressions in scoped changes before review.

Comments are unenforceable, rot as code evolves, and act as an escape hatch for agents to justify hacky workarounds instead of fixing the underlying design.

## 1. Scope the target

Default to changed files in the current diff (`git diff --name-only <base>...HEAD`, or `git status --short` for uncommitted work). Only touch explicit paths if the user names them. Never rewrite unrelated files outside scope.

## 2. Audit comments and suppressions

Inspect every comment and compiler/linter suppression in scope (for large diffs, spawn a dedicated subagent per file group):

### Delete unconditionally

- **Echoing & narrative comments** — anything restating what code does (`// get user by id`, `// loop through items`, section banners `// --- Helpers ---`).
- **Excuse comments** — prose justifying a hack, quick-fix, or weird workaround (`// keeping this fallback because...`). If deleting the comment exposes bad code, fix the code or extract a clean helper instead of keeping the comment.
- **Dead code** — commented-out lines or blocks (git holds history).
- **Changelog / author / AI-narration tags** — `// Added by...`, `// Updated for...`.

### Challenge suppressions

Audit every `eslint-disable`, `@ts-ignore`, `@ts-expect-error`, `# type: ignore`, `// nolint`, or `#[allow(...)]` in scope:

- Default action: **remove the suppression and fix the underlying type, boundary, or lint violation**.
- Keep only if you can verify an external/compiler constraint that cannot be expressed in types, and state that exact constraint.

### Preserve (~1% exception set)

Keep a comment **only** when it meets one of these three criteria:

1. **Public contract docstring** (`/** ... */`, GoDoc, Python docstring) on an exported module/seam where types alone cannot express invariants, ordering, or error modes.
2. **Verified load-bearing constraint** — an explicit guard (`"do not remove: <external system> requires <invariant>"`) backed by a test, spec, or verifiable external requirement.
3. **Tracked debt** — `// TODO(<ticket-id>): <context>` naming a real issue/ticket. Bare `// TODO:` without a ticket ID gets deleted or converted into a real issue.

## 3. Verify after cleanup

Re-run the repository's typechecker, linter, and touched tests on the scoped files to confirm removing comments or suppressions broke nothing and exposed no hidden errors.
