---
trigger_keywords: reframe, sharpen, delusional-prompt, deepcoding, prompt-amplification
name: reframe
description: Reframe fuzzy requirements with precise engineering vocabulary from neighboring fields and sharpen modest prompts into deeper, verification-backed goals (pstack reframe + sharpen / delusional prompts).
category: engineering
status: stable
---

# Reframe

Lift the ceiling on a task before writing code. Replace vague wording with precise domain concepts and turn modest band-aid requests into deeper goals backed by hard verification floors.

## When

- A prompt feels fuzzy, under-specified, or describes a symptom using lay language.
- A task asks for an incremental micro-tweak when a stronger target (e.g., deleting dead code, converting a whole bug class into an invariant, or removing an order-of-magnitude bottleneck) fits better.
- You want **deepcoding** (front-loading high-signal constraints before implementation) instead of vibecoding.

## Steps

### 1. Reframe the vocabulary

1. Identify the underlying problem class, ignoring surface implementation wording.
2. Borrow precise terms from neighboring disciplines that already solved this problem (e.g., "undo log" -> event sourcing/memento, "keep polling cleanly" -> edge-triggered reconciliation loop, "stop bad edits" -> static invariant/parser-level constraint).
3. Rewrite the user's request in 2 to 4 crisp sentences using those exact terms. Name what each borrowed term implies for edge cases and failure modes.

### 2. Sharpen (make it deeper, not bigger)

Do not expand feature scope. Raise the engineering bar on the **same** scope by pairing an ambitious goal with a hard verification floor:

- Replace "make this a bit faster" with "profile the limiter, cut redundant work by an order of magnitude, and prove it with `/benchmark-checklist`."
- Replace "fix this edge case" with "make this failure class unrepresentable in types or catch it in lint/CI, with a regression test proving it bites."
- Replace "clean up this file" with "find and delete dead paths, split along real state ownership, and keep all tests green."

### 3. Restate and lock the verification floor

Present the reframed prompt as:

- **Reframed Goal:** one crisp sentence in domain terms.
- **Borrowed Concepts:** 2 to 4 terms and the constraint each reveals.
- **Verification Floor:** the exact command, invariant, or proof artifact that prevents shortcuts.
- **Out of Scope:** what stays untouched so the task gets deeper, not wider.

Wait for user confirmation when the reframed goal materially changes direction.

## Never

- Never pad scope with unrequested features while sharpening.
- Never drop the verification floor when raising ambition.
- Never use jargon without stating the concrete constraint it buys.

## Proof

- Original vs reframed prompt side by side with a named verification floor.
