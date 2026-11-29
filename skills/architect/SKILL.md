---
trigger_keywords: architect, deep-modules, interface-design, architecture-seams, refactoring-design
name: architect
description: "Sketch types, signatures, and module structure before code, then stay in the loop while implementation fills in. Use for /architect, 'architect this', 'design this', or non-trivial work where jumping to code would lock in the wrong shape."
category: engineering
status: stable
---

# Architect

Design before implementing. Sketch types, function signatures, class shapes, and module boundaries with `not implemented` bodies and pseudocode. Synthesize across perspectives, then fill in code against the chosen sketch. If implementation proves the sketch wrong, throw it out and redesign.

## 1. Ground

Inspect the relevant files and trace every system, caller, and invariant the change touches.

## 2. Sketch

Subtract before you add: delete dead code, collapse redundant layers, or simplify existing abstractions before bolting on new ones.

Draft **two distinct shapes** focusing on types, signatures, module boundaries, and seams (see [DEEPENING.md](references/DEEPENING.md) for dependency classification).

For large or contested designs, run `/arena` instead of sketching alone.

## 3. Agree

Pick the shape where:

1. Each piece of state has **one owner**.
2. Each task has **one way** to do it.
3. Callers need to know **the least**.
4. Risky primitives (`useEffect`, raw timers, direct IPC/DB calls) are encapsulated behind the module with a lint/boundary rule banning direct external use.

## 4. Implement

Fill in the code against the agreed sketch while keeping module boundaries and invariants intact.

- **Migrate callers, then delete legacy APIs:** when replacing an internal API (and no external consumer requires backward compatibility), inventory callers, migrate them to the new contract, update tests to the new contract, and delete the old API and legacy-only tests in the same wave instead of keeping compatibility adapters.

## 5. Scrap and redesign

If implementation reveals a structural flaw, discard the broken shape and redesign from Step 2 instead of patching around it.
