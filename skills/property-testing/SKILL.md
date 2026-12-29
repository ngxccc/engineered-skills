---
trigger_keywords: property-testing, pbt, bombadil, fuzz, fast-check, hypothesis, rapid, ui-fuzzing
name: property-testing
description: Design and run property-based tests (fast-check, Hypothesis, Go rapid, Rust proptest) and autonomous UI exploration with Bombadil (@antithesishq/bombadil) to catch edge cases that example-based unit and E2E tests miss.
category: engineering
status: stable
disable-model-invocation: true
---

# Property Testing

Move up from hand-picked examples to invariants that must hold across randomized inputs, action sequences, and autonomous UI exploration.

## When

- Pure logic with rich edge cases (parsers, serializers, pricing, state reducers, schedulers).
- Web or terminal UIs where happy-path E2E misses broken transitions, dead buttons, or stuck states (`@antithesishq/bombadil`).
- After a bug escaped example-based unit tests and you want a general invariant that shrinks future counterexamples.

## Steps

### 1. Pick the right tool

| Target                | Tool                     | Focus                                                          |
| :-------------------- | :----------------------- | :------------------------------------------------------------- |
| TypeScript / JS logic | `fast-check`             | Round-trip, idempotency, invariants                            |
| Python logic          | `Hypothesis`             | Stateful rules, generators, shrinking                          |
| Go logic              | `pgregory.net/rapid`     | State-machine models, edge inputs                              |
| Rust logic            | `proptest`               | Shrinking, parsing, arithmetic                                 |
| Web / Terminal UI     | `@antithesishq/bombadil` | Autonomous click/input exploration + temporal/state properties |

### 2. Write invariants before generators

Express properties that hold for **every** valid input or state, avoiding re-implementing production logic inside the test:

- **Round-trip:** `decode(encode(x)) === x`
- **Idempotency:** `f(f(x)) === f(x)`
- **Conservation:** totals, counts, or balances match before and after a batch
- **Oracle / differential:** fast implementation matches simple reference implementation
- **UI safety (Bombadil):** no unhandled console/page errors, core landmark always renders, no dead-end modal/spinner states

### 3. Bombadil UI exploration starter (Web)

For web apps, install `@antithesishq/bombadil` as a devDependency and define properties using `always` and `extract`:

```ts
import { always, extract } from "@antithesishq/bombadil/browser";

const heading = extract((state) => state.document.querySelector("h1")?.textContent ?? "");

export const has_heading = always(() => heading.current.trim() !== "");
```

Run it against a local or preview URL:

```bash
npx bombadil browser test http://localhost:3000
```

Keep runs seeded and bounded in CI so failures reproduce deterministically.

### 4. Shrink and lock regressions

When a property fails:

1. Save the minimal shrunk counterexample (or seed) as a permanent deterministic regression test.
2. Fix the root cause, never weaken the property just to turn CI green.
3. Re-run both the regression case and the full randomized run.

## Never

- Never assert a duplicate copy of the production algorithm as the property.
- Never run Bombadil against production data or unisolated live accounts.
- Never suppress or delete a failing seed without explaining and fixing the root cause.

## Proof

- Exact test command, iteration/duration count, seed (if applicable), and exit code `0`.
- For caught bugs: minimal counterexample, root-cause fix, and passing re-run output.
