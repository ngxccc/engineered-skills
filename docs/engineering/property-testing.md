# Property Testing

## What it does

`property-testing` helps agents move from example-based tests to invariant-based testing. It covers code-level property libraries (`fast-check`, `Hypothesis`, Go `rapid`, Rust `proptest`) and autonomous browser/terminal UI exploration using `@antithesishq/bombadil`.

Instead of asserting one hand-picked input at a time, you state invariants (round-trip, idempotency, conservation, oracle equivalence, UI safety) and let the runner fuzz inputs or UI actions and shrink failures down to minimal reproducers.

## When to reach for it

- Testing parsers, serializers, schedulers, reducers, or billing/balance math with subtle edge cases.
- Exploring web or terminal UIs for unexpected state crashes beyond Playwright happy paths.
- Turning an escaped production bug into an invariant that guards a whole class of inputs.

## Common questions

**How is Bombadil different from Playwright?**

Playwright drives deterministic scripted journeys defined ahead of time. Bombadil explores the UI autonomously against correctness properties (`always`, `extract`) to surface flows you did not think to script. Use both together: Playwright for critical business paths, Bombadil for autonomous safety exploration.

**Does every feature need property tests?**

No. Use example tests for straightforward CRUD glue. Reach for property testing when input spaces branch widely, state transitions compose, or invariants matter more than specific samples.

## It's working if

- Every property checks a real invariant instead of copying the implementation.
- Failed runs print a reproducible seed or shrunk counterexample that becomes a regression test.
- Bombadil runs target an isolated local or preview instance, never production data.
