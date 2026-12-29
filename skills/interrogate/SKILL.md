---
trigger_keywords: interrogate, adversarial-review, tear-this-apart, find-blind-spots, challenge-this
name: interrogate
description: Run an adversarial multi-angle stress test on a change, diff, or design ("tear this apart", "find blind spots", "challenge this"), keeping only findings backed by concrete execution or code evidence.
disable-model-invocation: true
category: engineering
status: stable
---

# Interrogate

Try to break a change, plan, or design before it merges. Spawn independent adversarial reviewers, discard speculation, and keep only findings proved by code traces or real execution.

## When

- Before merging a high-risk change, concurrency fix, migration, or auth update.
- When asked to "tear this apart", "find blind spots", "play devil's advocate", or "challenge this design".
- After `code-review` passes and you want a sharper adversarial pass on assumptions and failure modes.

## Steps

### 1. Define the target and attack surfaces

State the exact scope (diff, branch, design doc, or file paths) and pick 2 to 4 adversarial angles suited to it:

- **Correctness & Edge Cases:** empty/max/malformed inputs, off-by-one, partial failure, stale state.
- **Concurrency & Recovery:** race conditions, duplicate delivery, crashes mid-step, non-idempotent retries.
- **Assumptions & Contracts:** callers that violate implicit rules, silent error swallowing, missing rollbacks.
- **Security & Abuse:** auth bypass, injection, privilege drift, secret leakage, unbounded resource growth.

### 2. Dispatch independent challengers

Spawn separate read-only subagents (one per angle, ideally across diverse perspectives/models when supported). Give each subagent only the target artifact and its attack angle, never your own reassuring summary.

### 3. Require execution or trace evidence

Drop every speculative "maybe" finding. A finding survives only when backed by:

- A failing test, reproduction command, or concrete input trace that hits the bug, or
- An exact file path, line range, and step-by-step execution path proving the invariant breaks.

### 4. Report ranked surviving findings

Group surviving findings by severity (`critical` / `high` / `medium`):

- **Claim:** one sentence describing the failure.
- **Evidence:** exact command output, repro input, or file/line trace.
- **Smallest Fix:** root-cause fix (never a symptom patch).

List discarded angles briefly as `Checked, no repro found` so the reviewer knows what was actually tested.

## Never

- Never report theoretical style nits as adversarial bugs.
- Never let the author subagent interrogate its own change in the same context.
- Never claim a finding is confirmed without a concrete repro or exact code trace.

## Proof

- Target ref/files tested, attack angles dispatched, and repro output or line-by-line trace for every surviving finding.
- Explicit count of findings dropped for lacking evidence.
