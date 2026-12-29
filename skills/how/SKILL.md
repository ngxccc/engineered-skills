---
trigger_keywords: how, why, explain-codebase, architecture-walkthrough, critique-design, onboarding
name: how
description: Explain how a subsystem or runtime flow works (or why it was built that way via git/ADR history), modeled on poteto/how and pstack why. Uses single-pass exploration for simple questions and parallel non-overlapping explorers for complex flows, plus optional critique mode.
category: engineering
status: stable
---

# How

Build an accurate mental model of a subsystem before editing it. Explain like a senior engineer onboarding a teammate, never as line-by-line annotated source code.

## When

- Before modifying an unfamiliar or cross-cutting module.
- When asked "how does X work?", "trace this flow", or "where does state live for Y?".
- When asked to critique a subsystem's design ("how does X work, and critique it").

## Steps

### 1. Pick mode and complexity

- **Mode:** `explain` (default: structure and runtime flow), `why` (motivation, trade-offs, history, and constraints from ADRs, git log/blame, PR context, and tests), or `critique` (only when asked to evaluate/critique).
- **Complexity:**
  - **Simple** (single module or narrow helper): explore in one direct pass.
  - **Complex** (cross-cutting flow, multiple services/layers): split into 2 to 4 non-overlapping slices (e.g., data model, state ownership, execution flow, UI/API boundary) and dispatch parallel read-only explorer subagents.
- If the prompt is slightly ambiguous, pick the best-guess interpretation and explore directly instead of blocking on clarifying questions.

### 2. Produce the structured explanation

Write five compact sections grounded in real files and symbols you opened:

1. **Overview:** 2 to 4 sentences summarizing what the subsystem does and its boundary.
2. **Key Concepts:** domain types, invariants, and single owners of state.
3. **How It Works:** end-to-end runtime flow (numbered steps or a small Mermaid flowchart if branching helps).
4. **Where Things Live:** short map of key directories and entry-point files (skip minor helpers).
5. **Gotchas:** surprising edge cases, implicit coupling, ordering rules, or fragile spots.

### 3. Why mode (when asked "why is this like this?")

Trace intent and historical constraints instead of guessing: check `git log -S` / `git blame`, ADRs (`docs/adr/`), `GLOSSARY.md`, `brain/codebase/`, and related tests/PR notes. Report: **Original Constraint**, **Rejected Alternatives** (if evidenced), **What Breaks If Changed**, and **Whether the Constraint Still Holds**.

### 4. Critique mode (only when requested)

After writing the explanation, run independent critique pass(es) (using fresh read-only subagent(s) with no prior draft bias) focused only on architecture, not line-level style:

- Wrong abstraction boundaries or leaky internals.
- Split state ownership or duplicated sources of truth.
- Harmful coupling, missing seams, or fragile invariants.

Classify each finding as **structural** (redesign boundary), **concern** (real risk to fix soon), or **observation** (worth noting).

## Never

- Never invent file paths, symbols, or behaviors you did not open and read.
- Never dump raw file listings or line-by-line code commentary in place of a mental model.
- Never mix code edits into a `how` walkthrough; edit only after explaining if asked.

## Proof

- Exact file paths and symbol names backing each claim in _How It Works_ and _Where Things Live_.
- For critique mode: independent findings grouped by severity (`structural` / `concern` / `observation`) with concrete evidence.
