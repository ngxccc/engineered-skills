---
trigger_keywords: no-comments, comment-cleanup, lint-suppressions
name: no-comments
description: "Strip ~99% of code comments, dead commented-out blocks, and unverified lint/type suppressions from a diff or target path before review. Use before /code-review, when cleaning up AI-generated slop, or when comments excuse brittle workarounds."
category: engineering
status: stable
disable-model-invocation: true
---

# No Comments (`no-comments`)

Delete ~99% of comments and unverified suppressions in scoped changes before review.

## 1. Scope the target

Target changed files in the current diff (`git diff --name-only <base>...HEAD`, or `git status --short` for uncommitted work), or an explicit path if specified. Leave unrelated files untouched.

## 2. Audit comments and suppressions

1. **Delete unconditionally:** echoing/narrative comments (`// get user`), section banners, commented-out dead code, changelog/author tags, and excuse comments justifying hacks. If removing an excuse exposes brittle code, fix the code.
2. **Challenge suppressions:** remove `eslint-disable`, `@ts-ignore`, `@ts-expect-error`, `# type: ignore`, `// nolint`, and `#[allow(...)]`, then fix the underlying type, boundary, or lint error.
3. **Encode constraint comments:** when you find a load-bearing constraint comment (`"do not remove..."`, `"must match X..."`), propose the cheapest type, test, or CI/lint check that enforces it programmatically, implement it on approval, and delete the comment.
4. **Preserve (~1% exceptions):** keep only (a) public contract docstrings carrying invariants types cannot express, (b) verified load-bearing constraints that no check can encode, and (c) tracked `// TODO(<ticket-id>): <context>` with a real issue ID.

## 3. Verify after cleanup

Re-run typecheck, lint, and touched tests on the scoped files.

## When to skip

- Generated files, lockfiles, vendored code, and license headers.

## Done when

- Scoped diff has zero echoing, dead-code, or excuse comments, zero unverified suppressions, and all checks pass.
