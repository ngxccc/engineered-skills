# Formal Verify

## What it does

`formal-verify` guides agents in applying mathematical verification to the small, highest-risk core of a system: **TLA+** (`tlaplus/tlaplus`) for concurrent and distributed state machines, and **Lean 4** (`leanprover/lean4`) for pure algorithmic invariants and authorization or math rules.

It enforces a strict decision ladder so teams only pay the cost of formal methods after types, tests, and property testing (`property-testing`) have done their job.

## When to reach for it

- Designing or auditing retries, locks, queues, distributed transactions, or crash-recovery protocols (TLA+).
- Locking down pure algorithms, policy evaluators, parsers, or accounting math where edge cases are unacceptable (Lean 4).

## Common questions

**Should I formally verify my whole app?**

No. Formal verification works best on a tiny, isolated core (50 to 200 lines of spec) where a single bug corrupts data or deadlocks workers. Keep UI and CRUD layers on types, tests, and `property-testing`.

**Does a TLA+ pass prove correctness for all sizes?**

No. TLC checks the spec exhaustively inside explicit bounds (for example, `Jobs = {"j1", "j2"}` and `MaxAttempts = 2`). Always state those bounds alongside the pass output.

## It's working if

- Every safety invariant and liveness property is stated in plain words before modeling.
- TLC runs cleanly with zero invariant violations within documented bounds.
- Lean 4 modules compile with zero `sorry` placeholders.
