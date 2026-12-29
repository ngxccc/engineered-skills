---
name: principle-sequence-verifiable-units
description: "Slice multi-step edits, migrations, and stacked PRs into small units where every unit ends in a verifiable state, checked before starting the next."
category: engineering
status: stable
disable-model-invocation: true
---

# Sequence Verifiable Units

Keep multi-step work small, ordered, and green at every boundary.

- Break migrations, refactors, and sweeps into independent units where each unit compiles, passes tests, and can be reviewed or reverted on its own.
- Verify the current unit before starting the next; never stack an untested edit on top of a broken intermediate state.
- Order commits and PRs so each step builds proof for the reviewer (additive or narrowing step first, behavior change next, dead-code removal last).
- When a step fails, fix or revert only that unit rather than debugging a giant uncommitted pile.
