---
trigger_keywords: tdd, test-driven-development, red-green-refactor, unit-tests, integration-tests
name: tdd
description: Test-driven development. Use when the user wants to build features or fix bugs test-first, mentions "red-green-refactor", or wants integration tests.
category: engineering
status: stable
---

# Test-Driven Development

Red-green loop at public seams. Consult `docs/standards/testing-and-fixtures.md`, `GLOSSARY.md`, and affected ADRs before starting.

See [tests.md](references/tests.md) for examples and [mocking.md](references/mocking.md) for mocking guidelines.

## 1. Agree on seams

1. Identify the public interface (see `/codebase-design` for seam/depth vocabulary).
2. List proposed seams with a one-line note on what each catches and misses.
3. Confirm the seams with the user before writing any test.

## 2. Run the vertical loop

1. **Red first:** write one failing behavior test at the confirmed seam; run it to prove it fails without the fix.
2. **Minimal green:** write only the code needed to pass that test.
3. **Independent expected values:** derive assertions from specs or known-good literals, never by recomputing the implementation logic.
4. **One vertical slice at a time:** test -> minimal implementation -> next slice. Defer refactoring to `/code-review`.

## When to skip

- Do not force a unit test when it requires brittle internal mocks, heavy E2E infrastructure, or production-only state; use the closest real verification (`verify-<app>`, integration test, or reproduction script) instead.

## Done when

- Every acceptance criterion or bug reproduction has a seam-level test that failed before the change and passes after.
