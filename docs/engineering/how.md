# How

## What it does

`how` explains how a subsystem, feature, or runtime flow works inside a codebase before you edit it. Inspired by `poteto/how`, it chooses between a single-pass walkthrough for small modules and 2 to 4 parallel non-overlapping explorers for cross-cutting flows.

Every answer follows five sections: **Overview**, **Key Concepts**, **How It Works**, **Where Things Live**, and **Gotchas**. When asked to critique a design, it adds an independent architecture critique pass classifying issues as `structural`, `concern`, or `observation`.

## When to reach for it

- Onboarding onto an unfamiliar area of a repo before changing code.
- Tracing an end-to-end request, state transition, or rendering pipeline.
- Auditing whether a subsystem's boundaries and state ownership make sense before a refactor.

## Common questions

**How is it different from `architect` or `/improve-codebase-architecture`?**

`how` explains and optionally critiques what already exists right now. `architect` designs the shape of new or changed modules, and `/improve-codebase-architecture` scans a whole repo to rank deepening opportunities into a visual report.

**Does it edit files?**

No. It runs read-only exploration and produces a mental model grounded in opened files and symbols.

## It's working if

- Every claim in _How It Works_ and _Where Things Live_ maps to real files and symbols you opened.
- Complex cross-cutting questions split cleanly across non-overlapping slices without duplicate reading.
- Critique findings focus on boundaries, state ownership, and coupling rather than line-level style nits.
