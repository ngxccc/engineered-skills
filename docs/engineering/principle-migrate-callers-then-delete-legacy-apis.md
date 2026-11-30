## What it does

`principle-migrate-callers-then-delete-legacy-apis` requires migrating all internal callers and deleting the legacy API and legacy-only tests in the same change wave, preventing future agents from copying obsolete patterns.

## When to reach for it

Model-invoked during internal API refactors, module deepening, or `/architect` implementations when no external consumers depend on backward compatibility.

## Common questions

**When are temporary compatibility adapters allowed?**

Only when external consumers require them or during an explicit expand-contract rollout with a tracked removal ticket.

**Why delete legacy-only tests?**

Tests that only lock down pre-refactor internals block cleanup and mislead future agents into preserving dead paths.

## It's working if

- Zero internal callers reference the old API after the change.
- The legacy API and its obsolete tests are deleted in the same PR.
