---
trigger_keywords: formal-verify, tla+, tlaplus, lean4, lean, model-checking, invariant-proof, theorem
name: formal-verify
description: Model concurrent or distributed protocols in TLA+ (tlaplus/tlaplus) and prove algorithmic invariants in Lean 4 (leanprover/lean4) when tests and fuzzing cannot exhaust edge cases. Includes a strict decision ladder and starter templates.
category: engineering
status: stable
disable-model-invocation: true
---

# Formal Verify

Reserve mathematical verification for the small core where a subtle bug is catastrophic and testing cannot enumerate every interleaving or edge case.

## When

- **TLA+:** distributed workflows, retries, locks, queues, leader election, idempotency across crashes, multi-step state machines where interleavings cause race conditions.
- **Lean 4:** pure algorithms, parsers, authorization policies, financial/balance math, or state-transition invariants where a machine-checked proof eliminates all counterexamples.

## Steps

### 1. Choose the lowest verification layer that suffices

Walk up the ladder only when the lower layer leaves unacceptable risk:

1. **Types & lint** (compile-time, cheapest): ban invalid states first.
2. **Unit & integration tests:** verify concrete behaviors.
3. **Property testing / Bombadil** (`../property-testing/SKILL.md`): fuzz randomized inputs and UI states.
4. **TLA+ model checking:** exhaustively check bounded state spaces of concurrent/distributed specs (safety + liveness).
5. **Lean 4 theorem proving:** prove mathematical properties hold for **all** inputs without bounds.

### 2. Scope the model strictly

- Model only the **risky core** (state variables, transitions, fault model like crash/retry/reorder), never the entire app or UI.
- Name every invariant (`Safety`: "bad state never happens") and temporal property (`Liveness`: "good state eventually happens") in plain words before writing syntax.

### 3. Scaffold and run the real checker

Read [`references/templates.md`](references/templates.md) for minimal TLA+ and Lean 4 starter skeletons.

- **TLA+ (TLC model checker):** define `Init`, `Next`, `Spec`, and invariants in `<Name>.tla` + `<Name>.cfg`, then run TLC (`tlc <Name>.tla` or `java -jar tla2tools.jar -config <Name>.cfg <Name>.tla`).
- **Lean 4:** keep the core model in a small pure module, state theorems without `sorry`, and run `lake build` or `lean <File>.lean`.

### 4. Link spec back to code

- Record the bounded assumptions (e.g., max retries, number of workers, assumed network model) at the top of the spec.
- Pair each checked invariant with the exact code file/function implementing it so drift is obvious during review.

## Never

- Never claim a proof or model check succeeded if you left `sorry` (Lean 4) or skipped running TLC.
- Never extrapolate a bounded TLC pass beyond its configured bounds without stating the bound.
- Never use TLA+ or Lean 4 for straightforward CRUD code that types and tests already cover.

## Proof

- Exact checker command (`tlc ...` or `lake build` / `lean ...`), bounds checked (for TLA+), zero `sorry` count (for Lean 4), and exit code `0`.
- For TLA+ counterexamples: exact state trace that violated the invariant and the corresponding design fix.
