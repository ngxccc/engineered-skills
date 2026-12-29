# Engineered Skills

Composable, small, model-agnostic skills for software engineering with AI agents — prioritizing precision, architectural discipline, and repeatable feedback loops over vibe coding.

---

## Installation (30-second setup)

Two ways in, two philosophies. Link skills directly from this central repository into your project directory for instant live updates across all agent sessions.

### 1. Setup Architecture: Hybrid 2-Tier

We use a **Hybrid 2-Tier** model to balance instant availability with clean context windows:

- **Tier 1: Core Skills (Global)** — Essential skills (`ask-skills`, `skill-router`, `git-flow`, `diagnosing-bugs`, `tdd`) linked once to user home directories (`~/.claude/skills`, `~/.omp/agent/skills`, `~/.agents/skills`). Always available across all repos with zero setup.
- **Tier 2: Domain Skills (Per-Project)** — Specialized or heavy skills (e.g. `dashboard-ui`, `wayfinder`, `to-tickets`) toggled only when a specific project needs them.

#### Tier 1: Install Global Core Skills (One-time Setup)

````bash
# Copy CLI binary to local bin:
cp ~/workspace/40-tools/engineered-skills/bin/engineered-cli ~/.local/bin/

# Link Core profile globally across all harnesses (claude, omp, agents, all):
engineered-cli --global --target all --profile core --yes

# Or enable specific skills globally for a chosen harness:
engineered-cli enable --global claude grill-me
engineered-cli enable --global omp grill-me
engineered-cli enable --global all grill-me

#### Tier 2: Manage Project Skills (Fast Toggles)

Inside any project directory:

```bash
# Quickly enable specific skills (auto-resolves dependencies):
engineered-cli enable dashboard-ui
engineered-cli enable to-tickets wayfinder

# Quickly disable skills:
engineered-cli disable dashboard-ui

# Check active global and project skills:
engineered-cli status

# Or apply a project preset profile:
engineered-cli --profile frontend --link --yes

# Or open interactive TUI:
engineered-cli
````

Available Profiles:

- `core`: `ask-skills`, `skill-router`, `git-flow`, `diagnosing-bugs`, `tdd`
- `plan`: `grill-with-docs`, `architect`, `to-spec`, `to-tickets`
- `build`: `implement`, `architect`, `no-comments`
- `verify`: `create-verification-skill`, `maintain-verification-skill`, `qa-audit`, `benchmark-checklist`
- `frontend`: `core` + `dashboard-ui`, `typescript-best-practices`
- `writing`: `writing-for-agents`, `writing-flashcards`, `writing-atomic-notes`, `unslop`
- `full`: all available skills

#### Plugin Mode (Antigravity, Claude Code & Cursor)

Running this repo as a plugin gives stronger automatic triggering than loose skills alone: it adds a compact always-on router rule (`rules/AGENTS.md` for Antigravity, `.cursor-plugin/rules/router.mdc` for Cursor) plus lightweight `SessionStart` / `PostToolUse` hooks (`hooks.json` / `hooks/hooks.json`) that remind the agent about `skill-router` and `brain/index.md`, and auto-rebuild `brain/index.md` whenever a note under `brain/` changes.

- **Antigravity (`agy`):** `plugin.json`, `hooks.json`, `rules/AGENTS.md` (validate with `agy plugin validate . --strict`, install with `agy plugin install .`).
- **Claude Code:** `.claude-plugin/plugin.json`, `hooks/hooks.json` (validate with `claude plugin validate .`, load with `claude --plugin-dir /path/to/engineered-skills`).
- **Cursor:** `.cursor-plugin/plugin.json`, `.cursor-plugin/rules/router.mdc`.

#### Manual Symlink Fallback

```bash
# Manual project symlinks:
mkdir -p .claude/skills
ln -s ~/workspace/40-tools/engineered-skills/skills/tdd .claude/skills/
ln -s .claude/skills .agents/skills
ln -s .claude/skills .omp/skills
```

### 2. Run `/setup-repo`

In your agent, run it once per repo. It will:

- Ask you which issue tracker you want to use (GitHub, Linear, or local files)
- Ask you what labels you apply to tickets when you triage them (`/triage` uses labels)
- Ask you where you want to save any docs created

### 3. Bam — you're ready to go

---

## Why These Skills Exist

Addresses four core failure modes in AI agent development:

| Failure Mode                | Root Cause                                            | Solution Skill                                                                                                                                                        |
| :-------------------------- | :---------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **1. Misalignment**         | Agent builds without understanding human intent.      | [`/grill-me`](./skills/grill-me/SKILL.md), [`/grill-with-docs`](./skills/grill-with-docs/SKILL.md) — Relentlessly interviews intent before writing code.              |
| **2. Verbosity & Jargon**   | Missing domain language causes agent token waste.     | [`domain-modeling`](./skills/domain-modeling/SKILL.md) — Builds Ubiquitous Language (`GLOSSARY.md`) to decode project jargon.                                         |
| **3. Non-Working Code**     | Missing feedback loops during implementation.         | [`/tdd`](./skills/tdd/SKILL.md), [`diagnosing-bugs`](./skills/diagnosing-bugs/SKILL.md) — Red-green-refactor testing and gated debugging loops.                       |
| **4. Architecture Entropy** | Fast coding leads to complex "ball-of-mud" codebases. | [`/to-spec`](./skills/to-spec/SKILL.md), [`/improve-codebase-architecture`](./skills/improve-codebase-architecture/SKILL.md) — Enforces deep modules and clean seams. |

---

## Reference

These split on one axis — who can invoke them. **User-invoked** skills are reachable only when you type them (e.g. `/grill-me`); their job is to orchestrate. **Model-invoked** skills can be invoked by you _or_ reached for automatically by the agent when the task fits; they hold the reusable discipline. A user-invoked skill may invoke model-invoked skills, but never another user-invoked one.

### Engineering

Skills used daily for code work.

**User-invoked**

- **[ask-skills](./skills/ask-skills/SKILL.md)** — Ask which skill or flow fits your situation. A router over the user-invoked skills in this repo.
- **[grill-with-docs](./skills/grill-with-docs/SKILL.md)** — Stress-test and sharpen a plan or design against a codebase, updating `GLOSSARY.md` and ADRs inline.
- **[triage](./skills/triage/SKILL.md)** — Move issues through a state machine of triage roles.
- **[improve-codebase-architecture](./skills/improve-codebase-architecture/SKILL.md)** — Scan a codebase for deepening opportunities, present them as a visual report, then grill through whichever one you pick.
- **[setup-repo](./skills/setup-repo/SKILL.md)** — Configure this repo for the engineering skills (issue tracker, triage labels, domain doc layout, and the 7-pillar engineering standards under `docs/standards/`). Run once per repo before using the other engineering skills.
- **[to-spec](./skills/to-spec/SKILL.md)** — Turn the current conversation into a spec and publish it to the issue tracker. No interview — just synthesizes what you've already discussed.
- **[to-tickets](./skills/to-tickets/SKILL.md)** — Break any plan, spec, or conversation into a set of tracer-bullet tickets, each declaring its blocking edges — written as text in a local file, or as native blocking links on a real tracker.
- **[implement](./skills/implement/SKILL.md)** — Build the work described by a spec or set of tickets, driving `/tdd` at pre-agreed seams and closing out with `/code-review` before committing.
- **[wayfinder](./skills/wayfinder/SKILL.md)** — Plan a huge chunk of work, more than one agent session can hold, as a shared map of decision tickets on the issue tracker — resolve them one at a time until the way to the destination is clear.
- **[implement-spec](./skills/implement-spec/SKILL.md)** — Implement an entire spec on an integration branch, running subagents across the task graph in parallel.
- **[retro](./skills/retro/SKILL.md)** — Conduct a retrospective on a coding session, improving the agent's environment (architecture, types/lint, tests, standards) for future runs.
- **[agent-audit](./skills/agent-audit/SKILL.md)** — Audit an AI agent and skills setup for token waste, skill sprawl (~100 ceiling), overlapping descriptions, bloated `SKILL.md`/`AGENTS.md` files, sub-hourly cron triggers, and script-extraction candidates.
- **[create-verification-skill](./skills/create-verification-skill/SKILL.md)** — Generate a project-local verification skill (`verify-<app>`) and user-POV feature map, proved end-to-end before handoff.
- **[maintain-verification-skill](./skills/maintain-verification-skill/SKILL.md)** — Audit a project's `verify-<app>` skill and feature map against source code and live execution without editing product code.
- **[qa-audit](./skills/qa-audit/SKILL.md)** — Spawn a fresh read-only QA subagent to run `verify-<app>` like a real user, vet perf with `/benchmark-checklist`, and draft deduplicated bug reports.
- **[principle-build-the-lever](./skills/principle-build-the-lever/SKILL.md)** — Do the first unit by hand, then build the smallest deterministic script or codemod for repeated work.
- **[principle-make-operations-idempotent](./skills/principle-make-operations-idempotent/SKILL.md)** — Make state-mutating operations safe to rerun and recover cleanly from partial runs.
- **[principle-migrate-callers-then-delete-legacy-apis](./skills/principle-migrate-callers-then-delete-legacy-apis/SKILL.md)** — Migrate all internal callers and delete legacy APIs in the same wave instead of keeping compatibility shims.
- **[principle-subtract-before-you-add](./skills/principle-subtract-before-you-add/SKILL.md)** — Delete dead paths and simplify existing layers before introducing new abstractions.
- **[interrogate](./skills/interrogate/SKILL.md)** — Run an adversarial multi-angle stress test on a change or design, keeping only findings backed by concrete execution or code-trace evidence.
- **[arena](./skills/arena/SKILL.md)** — Spawn parallel candidates in isolated workspaces against an explicit rubric, cross-judge, pick one base, graft winning parts, and verify.
- **[benchmark-checklist](./skills/benchmark-checklist/SKILL.md)** — Vet a performance measurement (limiter, tuning, limits, errors, repeatability, relevance, and work done) before reporting or acting on it.

**Model-invoked**

- **[prototype](./skills/prototype/SKILL.md)** — Build a throwaway prototype to answer a design question — a single shareable HTML file for state/logic questions, or several radically different UI variations toggleable from one route.
- **[diagnosing-bugs](./skills/diagnosing-bugs/SKILL.md)** — Disciplined diagnosis loop for hard bugs and performance regressions: build a feedback loop that goes red on this bug -> minimise -> hypothesise -> instrument -> fix -> regression-test.
- **[research](./skills/research/SKILL.md)** — Investigate a question against high-trust primary sources and capture the findings as a cited Markdown file in the repo, run as a background agent.
- **[tdd](./skills/tdd/SKILL.md)** — Test-driven development with a red-green-refactor loop. Builds features or fixes bugs one vertical slice at a time.
- **[domain-modeling](./skills/domain-modeling/SKILL.md)** — Actively build and sharpen a project's domain model — challenge terms against the glossary, stress-test with edge-case scenarios, and update `GLOSSARY.md` and ADRs inline.
- **[architect](./skills/architect/SKILL.md)** — Sketch types, signatures, and module structure before code, then stay in the loop while implementation fills in.
- **[code-review](./skills/code-review/SKILL.md)** — Two-axis review of the diff since a fixed point: Standards (does it follow the repo's coding standards, plus a Fowler smell baseline?) and Spec (does it faithfully implement the originating issue/spec?), run as parallel sub-agents so neither pollutes the other.
- **[wizard](./skills/wizard/SKILL.md)** — Generate an interactive bash wizard that walks a human through steps only they can perform: provisioning infrastructure, setting up credentials or CI secrets, walking an unfamiliar third-party dashboard, or running a one-off migration or cutover.
- **[git-flow](./skills/git-flow/SKILL.md)** — Git branching, Conventional Commits formatting, and 3-Tier visual PR creation workflows.
- **[security-audit](./skills/security-audit/SKILL.md)** — Defensive, source-first security guidance and 6-phase vulnerability review for codebases, APIs, services, CLI tools, libraries, and daemons.
- **[blast-radius](./skills/blast-radius/SKILL.md)** — Find what a change could break beyond the diff and prove the key safety invariant by running real code.
- **[no-comments](./skills/no-comments/SKILL.md)** — Strip ~99% of code comments, dead commented-out blocks, and unverified lint/type suppressions from a diff or target path before review.
- **[typescript-best-practices](./skills/typescript-best-practices/SKILL.md)** — Enforce strict TypeScript type-system and boundary discipline (discriminated unions, branded types, `unknown` over `any`, `never` exhaustiveness, and `tsconfig`/`oxlint` gates).
- **[repo-readiness](./skills/repo-readiness/SKILL.md)** — Deterministically audit whether a repo meets baseline engineering and AI-agent readiness (strict types, lint/format/boundaries, automated tests, E2E and `verify-<app>`, CI/CD gates, pre-commit hooks, standards, lockfile, and `.env` hygiene).
- **[skill-router](./skills/skill-router/SKILL.md)** — Automatically classify a request and route it to the right skill or workflow chain while honoring invocation boundaries, intent restatement, script-first checks, and proof-before-done gates.
- **[how](./skills/how/SKILL.md)** — Explain how a subsystem or runtime flow works, trace why it exists (ADRs/git history), or run an independent architecture critique pass modeled on `poteto/how`.
- **[reframe](./skills/reframe/SKILL.md)** — Reframe fuzzy requirements with precise engineering vocabulary and sharpen modest prompts into deeper, verification-backed goals (`pstack` `reframe` + `sharpen`).
- **[brain-memory](./skills/brain-memory/SKILL.md)** — Persistent Markdown memory vault (`brain/` + `index.md`) modeled on `poteto/brainmaxxing`, supporting recall, reflect, ruminate, and meditate with a deterministic index script.
- **[property-testing](./skills/property-testing/SKILL.md)** — Property-based tests (`fast-check`, `Hypothesis`, Go `rapid`, Rust `proptest`) and autonomous UI exploration with `@antithesishq/bombadil`.
- **[formal-verify](./skills/formal-verify/SKILL.md)** — Formal verification decision ladder, workflow, and starter templates for TLA+ (`tlaplus/tlaplus`) and Lean 4 (`leanprover/lean4`).
- **[principle-prove-it-works](./skills/principle-prove-it-works/SKILL.md)** — Verify every change against real artifacts directly; reject proxies like timestamps, caches, self-reports, or "it compiles".
- **[principle-explain-the-number](./skills/principle-explain-the-number/SKILL.md)** — Name the limiting factor, prove the real work ran, and rule out noise before trusting or reporting any metric or speedup.
- **[principle-sequence-verifiable-units](./skills/principle-sequence-verifiable-units/SKILL.md)** — Slice multi-step edits, migrations, and stacked PRs into small units that end in a verifiable state before starting the next.

### Productivity

General workflow tools, not code-specific.

**User-invoked**

- **[grill-me](./skills/grill-me/SKILL.md)** — Relentlessly stress-test and sharpen a plan, decision, or wild idea through interview until every branch of the design tree is resolved.
- **[teach](./skills/teach/SKILL.md)** — Teach the user a new skill or concept over multiple sessions, using the current directory as a stateful teaching workspace.

**Model-invoked**

- **[docs](./skills/docs/SKILL.md)** — Manage codebase documentation, ADRs (Simple & Formal), RFCs, System Design Specs, and SSOT Workflows with automated validation.
- **[grilling](./skills/grilling/SKILL.md)** — Stress-test a plan, decision, or idea relentlessly by interview until every branch of the design tree is resolved. The reusable interview primitive behind `grill-me`, `grill-with-docs`, `triage`, `wayfinder` and `improve-codebase-architecture`.
- **[dashboard-ui](./skills/dashboard-ui/SKILL.md)** — In-app UI and design system for dashboards, data tables, forms, modals, and settings screens.
- **[writing-for-agents](./skills/writing-for-agents/SKILL.md)** — Writing documents for agents: skills, AGENTS.md/CLAUDE.md, and any doc an agent reaches by a pointer.
- **[unslop](./skills/unslop/SKILL.md)** — Edit text, docs, specs, PR bodies, and commit messages to remove AI writing patterns using 24 concrete rules.

### Guides

- **[Poteto / Lauren Tan Field Manual](./docs/guides/poteto-field-manual.md)** — Synthesized reference mapping the Inverted Trust Pyramid, Deepcoding, High Output Management, 12 Grok Bot rules, 5-layer Software Factory repos, and all 7 `pstack` principles to skills in this repo.
