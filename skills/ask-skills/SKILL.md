---
trigger_keywords: ask-skills, skill-router, skill-selection, help-workflow
name: ask-skills
description: Ask which skill or flow fits your situation. A router over the skills in this repo.
disable-model-invocation: true
category: engineering
status: stable
---

# Ask Skills

You don't remember every skill, so ask.

Before stating what a skill does or recommending a step be skipped, read that skill's `SKILL.md`: the summaries here are for orientation only.

A **flow** is a path through the skills. Most paths run along one **main flow**, and two **on-ramps** merge onto it. Everything else is standalone, or a vocabulary layer that runs underneath.

## The main flow: idea → ship

The route most work travels. You have an idea and want it built.

1. **`/grill-with-docs`**, stress-test and sharpen the idea by interview. Start here whenever you are **working in a working directory**: it's stateful, challenging unviable premises upfront and retaining settled terminology in `GLOSSARY.md` and ADRs. (No working directory? Use `/grill-me`, see Standalone. Both run the same `/grilling` primitive; `grill-with-docs` is the one that leaves a paper trail, which makes it the better of the two whenever a repo is there to leave it in.)
2. **Branch, can you settle every question in conversation?** If a question needs a runnable answer (state, business logic, a UI you have to see), detour through a prototype in its own session:
   - **`/prototype`** to answer the question with throwaway code, kept on a `prototype/<name>` branch,
   - bring back only the answer, and point the original idea thread at that branch.
3. **Branch, is this a multi-session build?**
   - **Yes** → **`/to-spec`** (turn the thread into a spec), then **`/to-tickets`** to split it into tracer-bullet tickets, each declaring its **blocking edges**. Then work the tickets one of two ways:
     - **`/implement`** per ticket, **`/clear`ing context between each one**. On a local tracker that's one file per ticket under `.scratch/<feature>/issues/`, worked blockers-first by hand; on a real tracker the edges become native blocking links, so any ticket whose blockers are done can be grabbed. Each ticket is self-contained, so the last one's context is disposable.
     - **`/implement-spec`** for the whole spec in one run. It reads the tickets as a **task graph**, runs implementer subagents across the ready **frontier** in parallel in isolated worktrees, and lands everything on one **integration branch**. Reach for it when you'd rather orchestrate the build than drive each ticket yourself.
   - **No** → **`/implement`** right here, in the same context window.

   Either way, code gets built by driving **`/tdd`** (one red-green slice at a time), cleaned with **`/no-comments`** (stripping comment slop and unverified lint/type suppressions), verified end-to-end with `verify-<app>` when present, and closed out with **`/code-review`**, a two-axis review (Standards + Spec) of the diff that calls **`/blast-radius`** when shared interfaces or contracts change. `/implement` runs these per ticket; `/implement-spec`'s implementers each drive `/tdd`, and it runs `/no-comments`, `verify-<app>`, and one `/code-review` over the integration branch. Reach for **`/tdd`** on its own when you just want to build a concrete behaviour test-first without a full spec, **`/no-comments`** whenever a branch has accumulated comment slop or suppressions, **`/code-review`** on its own whenever you want to review a branch or PR against a fixed point, and **`/blast-radius`** when you want to prove a risky change is safe by running code.

   When the work goes up as a pull request, **`/git-flow`** shapes the branch, atomic commits, and PR body: visual-first summaries (diagrams, diffs, images), before/after evidence, and a merge danger assessment.

4. **`/retro`** closes the loop. After a build, and especially one that went sideways, it looks back over the session and suggests changes to the agent's **environment**, not the code: navigation pointers, automated checks, the coding standards `/code-review` enforces, steering files, tooling. Mechanical mistakes become deterministic checks; judgement calls become coding standards. The next build then starts from a better environment.

### Context hygiene

Keep steps 1–3 in **one unbroken context window**, don't compact or clear until after `/to-tickets`, so the grilling, spec, and tickets all build on the same thinking. Each `/implement` then starts fresh, working from the ticket.

The limit on this is the **[smart zone](https://www.aihero.dev/ai-coding-dictionary/smart-zone)**: the window (~150k tokens on state-of-the-art models) within which the model still reasons sharply. If a session approaches it before `/to-tickets`, don't push on degraded, `/compact` at the nearest phase boundary and carry on (see Phase boundaries).

## On-ramps

A starting situation that generates work, then merges onto the main flow.

- **Bugs and requests piling up** → **`/triage`**. It moves issues through triage roles and produces agent-ready issues, which **`/implement`** later picks up.

  Triage is only for issues **you didn't create**, bug reports, incoming feature requests, anything that arrives raw. Tickets that `/to-tickets` produced are already agent-ready, so **don't triage them**.

- **Something's broken** → **`/diagnosing-bugs`**. For the hard ones: the bug that resists a first glance, the intermittent flake, the regression that crept in between two known-good states. It refuses to theorise until it has a **tight feedback loop**, one command that already goes red on _this_ bug, then fixes with a regression test. Its post-mortem hands off to **`/improve-codebase-architecture`** when the real finding is that there's no good seam to lock the bug down.

- **A huge, foggy effort, a greenfield project or a huge feature build, too big for one session** → **`/wayfinder`**, the most cognitively demanding flow here. When the way from here to the destination isn't visible yet, it charts a **shared map** of **decision tickets** on the issue tracker and resolves them one at a time, producing **decisions, not deliverables**, until the fog is pushed back and the way is clear. Where **`/grill-with-docs`** sharpens an idea you can hold in one session, wayfinder is for the idea you can't, and it's slower and denser, so save it for exactly that, never a well-scoped feature.

  When the map clears, **it hands off, it doesn't build**: merge onto the main flow at **`/to-spec`**, which collapses the map's linked decisions into a buildable plan, then `/to-tickets` and `/implement` as usual. Looping the map straight into `/implement` skips that collapse and throws the linked detail away, go straight to `/implement` only when the effort turned out genuinely small.

## Codebase health

Not feature work, upkeep.

- **`repo-readiness`**: run first on a new or inherited repo to audit setup with a deterministic script (strict types, lint/format/boundaries, automated tests, E2E and `verify-<app>`, CI/CD gates, pre-commit hooks, `AGENTS.md`/`docs/standards/`, lockfile, `.env` hygiene). Hands off each gap to `/setup-repo`, `/setup-ts-deep-modules`, `/create-verification-skill`, `tdd`, or `security-audit`.
- **`/agent-audit`**: run periodically to inspect all skills, instruction files, and scheduled workflows for token waste, skill sprawl (~100 ceiling), overlapping descriptions, sub-hourly cron timers, and fixed steps that should become scripts.
- **`/improve-codebase-architecture`**: run whenever you have a spare moment to keep the codebase good for agents to operate in. It surfaces **deepening opportunities**, from repo shape (duplicated modules, lockfile sprawl, dead config) down to individual modules; picking one _generates an idea_ you can take into the main flow at `/grill-with-docs`. It's the survey that finds the candidates; **`/architect`** (below) is the bench you design the chosen one on.

## Vocabulary underneath

Two model-invoked references that run _beneath_ the other skills, each the single source of truth for its vocabulary. Reach for them directly when the **words**, not the process, are the problem; or let the skills above pull them in.

- **`/domain-modeling`**: sharpen the project's _domain_ language: challenge a fuzzy term, resolve an overloaded word ("account" doing three jobs), record a hard-to-reverse decision as an ADR. It's the active discipline `/grill-with-docs` drives to keep `GLOSSARY.md` a clean glossary.
- **`/architect`**: design deep modules (two candidate shapes, single state owner, clean seam, encapsulate-and-ban). `/tdd` and `/improve-codebase-architecture` both speak it.
- **`/arena`**: spawn parallel candidates on isolated `branch` workspaces against a 3–6 point rubric, pick one winning base, graft strengths, and verify.

## Phase boundaries

A **phase** is a chunk of work inside a session, the grilling, the implementation, the QA. At the **boundary** between two of them you have four options, and picking between them is the fuzziest decision in this whole map:

- **Continue**: stay put. Costs nothing, loses nothing.
- **`/clear`**: empty the window, when nothing here matters to what's next.
- **Subagent**: send a tightly-scoped task to its own window and get a report back.
- **`/compact`**: compress this context and seed a fresh session with it. The **default**, at the bottom of the tree rather than the first reach.

Read [PHASE-BOUNDARIES.md](references/PHASE-BOUNDARIES.md) for the ordered tree, the four questions, the reasoning behind each branch, and why the primary-source cost makes **Continue** the one to rule out first. Make the decision **at** a boundary; mid-phase, continue or split the rest into subagents.

## Standalone

Off the main flow entirely.

- **`/grill-me`**: the same relentless interview as `/grill-with-docs`, but **stateless**: it saves nothing locally and builds no `GLOSSARY.md`. Reach for it when you are **not working in a working directory**, sharpening a plan, a design, a piece of writing, anything with no repo under it. If you are in a working directory, use `/grill-with-docs` instead: it runs the same interview and leaves a paper trail, so it is strictly the better one.
- **`/grilling`**: the interview primitive itself: rounds, the frontier, facts are the agent's job and decisions are yours. `/grill-me` and `/grill-with-docs` are the two named ways in, and `/triage`, `/wayfinder` and `/improve-codebase-architecture` all run it internally. Reach for it directly only when you want the interview with no wrapper around it.
- **`/prototype`**: a small, throwaway program that answers one design question: does this state model feel right, or what should this UI look like. Throwaway is a constraint on how the code is written, not a promise to destroy it: the answer folds into the real code, and the prototype itself is kept as a **primary source** on a `prototype/<name>` branch out of main, pointed at from the implementation issue. It's the detour in step 2 of the main flow, but reach for it any time a design question is hard to settle on paper.
- **`/research`**: delegate reading legwork to a **background agent**: it investigates a question against **primary sources**, then leaves a cited Markdown file in the repo. Keep working while it reads. The file it produces is something to take _into_ the main flow at `/grill-with-docs`, research feeds the thinking, it doesn't replace it.
- **`/wizard`**: for the steps only a **human** can take: provisioning infrastructure, setting up credentials or CI secrets, clicking through an unfamiliar third-party dashboard, running a one-off migration or cutover. It generates an interactive bash script that opens each URL, captures each value, and writes it into `.env` and GitHub secrets, so the procedure stops being something you re-explain to an agent every time. Model-invoked, so the agent reaches for it the moment it hits a wall only you can pass. If the agent could just do it itself, it should; this is for where a human is genuinely in the loop.
- **`/teach`**: learn a concept over multiple sessions, using the current directory as a stateful workspace.
- **`/writing-for-agents`**: reference for writing documents agents consume: skills, AGENTS.md, pointed-at docs.
- **`/docs`**: analyze codebase, manage ADRs (Simple & Formal), RFCs, System Design Specs, Formal Specs (Invariants & Edge Cases), and SSOT Workflows with automated validation scripts.
- **`/git-flow`**: git branching, Conventional Commits, and 3-Tier PR creation workflows.
- **`/security-audit`**: defensive, source-first security guidance and 6-phase vulnerability audit for codebases, APIs, services, CLI tools, libraries, and daemons (runs in guidance mode by default; full 6-phase audit only when explicitly requested).
- **`/create-verification-skill`**: generate a project-local `verify-<app>` skill and user-POV feature map to prove real app behavior end-to-end.
- **`/maintain-verification-skill`**: audit and sync an existing `verify-<app>` skill and feature map against source code and live execution.
- **`/qa-audit`**: spawn a fresh read-only QA subagent to run `verify-<app>` end-to-end, vet perf if requested, and draft deduplicated bug reports.
- **`/no-comments`**: strip ~99% of code comments, dead commented-out blocks, and unverified lint/type suppressions before review.
- **`/benchmark-checklist`**: vet a performance measurement (limiter, tuning, limits, errors, repeatability, relevance, and whether the work happened) before reporting or acting on it.
- **`/typescript-best-practices`**: enforce strict TypeScript type-system and boundary discipline (discriminated unions, branded IDs, `unknown` over `any`, `never` exhaustiveness, and `tsconfig`/`oxlint` gates).
- **`/unslop`**: edit docs, specs, PR bodies, and commit messages to remove AI writing patterns using 24 concrete rules.
- **`/dashboard-ui`**: in-app UI and design system for dashboards, data tables, forms, modals, and settings screens with full tokens, responsive layouts, and anti-slop rules.
- **`how`**: explain how a subsystem or flow works (single-pass or parallel non-overlapping explorers), trace `why` it exists via ADRs/git history, or run an optional architecture critique pass.
- **`reframe`**: translate fuzzy requests into precise engineering terms and sharpen modest prompts into deeper goals with a hard verification floor.
- **`/interrogate`**: adversarial multi-angle stress test on a change or design that keeps only findings backed by execution proof or exact code traces.
- **`brain-memory`**: persistent Markdown memory vault under `brain/` with `index.md` (`recall`, `reflect`, `ruminate`, `meditate`) and a deterministic index rebuild script.
- **`property-testing`**: invariant-based testing (`fast-check`, `Hypothesis`, Go `rapid`, Rust `proptest`) and autonomous browser/TUI exploration with `@antithesishq/bombadil`.
- **`formal-verify`**: mathematical verification for high-risk cores using TLA+ state-machine checking and Lean 4 theorem proving.
- **`skill-router`**: model-invoked auto-dispatcher that selects the right skill or workflow chain, restates Goal/Problem/Limits when ambiguous, runs scripts before LLM exploration, respects user-invoked gates, and requires proof before completion.

## Precondition

**`/setup-repo`**, run before your first engineering flow to configure the issue tracker, triage labels, and doc layout the other skills assume. Custom issue trackers also work.
