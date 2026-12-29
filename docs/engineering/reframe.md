# Reframe

## What it does

`reframe` combines two `pstack` Layer 1 habits into one skill: **reframe** (translate lay descriptions into precise terminology from neighboring engineering fields) and **sharpen** (turn modest prompts into deeper, verification-backed goals instead of local tweaks).

It implements Lauren Tan's _deepcoding_ rule: invest high-signal vocabulary and hard verification floors _before_ writing code so agents escape shallow local patches.

## When to reach for it

- Starting a complex task whose prompt still uses fuzzy symptom language.
- Pushing an agent past small band-aids toward root-cause architecture, type constraints, or measurable speedups.
- Tightening a prompt before handing it to `/architect`, `/to-spec`, or `/implement-spec`.

## Common questions

**Does sharpening expand scope?**

No. Deeper means attacking the root cause or removing whole classes of failure on the same goal, never sneaking in extra features.

**How is it different from `/grill-with-docs`?**

`/grill-with-docs` runs a multi-turn interview to resolve open design decisions and update `GLOSSARY.md`/ADRs. `reframe` quickly sharpens the wording, concepts, and verification floor of a single task prompt.

## It's working if

- The rewritten prompt names concrete engineering concepts and the edge cases they imply.
- Scope stays equal or smaller while the verification floor becomes strict and checkable.
- Out-of-scope boundaries are explicit.
