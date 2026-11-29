---
trigger_keywords: arena, throw-it-in-the-arena, parallel-candidates, rubric-judging
name: arena
description: "Spawn N parallel candidates in isolated workspaces against an explicit rubric, cross-judge, pick the strongest base, graft winning parts, and verify. Use for /arena, 'arena this', 'throw it in the arena', or non-trivial tasks where a single attempt risks locking in the wrong shape."
disable-model-invocation: true
category: engineering
status: stable
---

# Arena

Run parallel candidates against a fixed rubric, pick one base, graft the strongest pieces from losing candidates, and verify.

## Phase A: Frame

1. Lock the task prompt as an immutable contract for all candidates.
2. State the exact artifact and derive **3 to 6 concrete, gradeable rubric criteria** (e.g., "adds `--dry-run` that skips writes", not "code is clean").
3. Isolate each candidate in its own `branch` workspace (or separate output directory) so candidates never share mutable state.

## Phase B: Fan out

Spawn **2 to 3 parallel subagents** in the background using the harness's default/available models (no hardcoded vendor model IDs), passing each the immutable task, grounding paths, and its isolated workspace.

## Phase C: Cross-judge

Evaluate every candidate end-to-end against each rubric criterion from Phase A, recording concrete passes, failures, and structural trade-offs.

## Phase D: Pick a base

Select the single highest-scoring candidate as the base implementation.

## Phase E: Graft

Extract stronger algorithms, cleaner abstractions, or missing edge-case handling from losing candidates and graft them onto the chosen base without breaking its structure.

## Phase F: Verify

Run typecheck, lint, and tests (plus `verify-<app>` if present) on the synthesized result to prove every rubric criterion passes.

## When to skip

- Trivial edits, single-file bug fixes, or tasks with one obvious implementation path.
