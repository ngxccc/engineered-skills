# Code Comment Taxonomy & Standards

## Core Philosophy

> **"Delete ~99% of comments. Code and types are the source of truth."**  
> Comments are unenforceable, rot quickly, and act as an escape hatch for AI agents to justify hacky workarounds. If code needs an inline explanation, rename symbols, extract a deep module, or encode the constraint in types/lints instead.

---

## The 3 Allowed Exceptions (~1%)

- **Tier 1 (Public APIs & Contracts)**: TSDoc / JSDoc (`/** ... */`) on exported modules/helpers specifying invariants that types alone cannot express.
- **Tier 2 (Verified Load-Bearing Constraints)**: Concise English sentence explaining a non-obvious external constraint or invariant (with proof or issue link), never an excuse for a workaround.
- **Tier 3 (Tracked Debt)**: `// TODO(ticket-id):` comments naming an actual issue or condition.
- **Everything else (Prohibited)**: Echoing code, narrative "what/how" comments, excusing poor naming/hacks, dead commented code, changelog tags, or non-English comments. Run `/no-comments` before review to strip these.

---

### Tier 1: TSDoc / JSDoc (`/** ... */`) — Public & Shared APIs

**Scope**: Exported utilities (`utils/`), shared test helpers (`test/helpers/`, `test/factories/`, `test/mothers/`), custom decorators, pipes, guards, and complex domain service methods.

```ts
/**
 * Short one-line summary of intent.
 *
 * @param param1 Description
 * @returns Description
 */
```

---

### Tier 2: Technical Rationale Comments (Natural Prose) — Why, Not What

**Scope**: Non-obvious architectural decisions, security safeguards, concurrency handling, resilience strategies, and third-party library workarounds.  
**Format**: Concise, natural English sentences explaining the technical reason, invariant, or failure mode prevented. (Do not mandate artificial prefixes like `// WHY:`; write direct, professional prose).

```ts
// Fail-open strategy if Redis rate-limiter is offline, prioritizing API availability.
return true;
```

---

### Tier 3: `// TODO:` Comments — Tracked Technical Debt

**Rule**: NEVER write bare `// TODO: fix this`. Every TODO must name the context, issue, or condition: `// TODO(ticket-id): context`.

---

### Tier 4: Banned Comments (Strictly Prohibited)

- **Echoing Code**: Stating what code already expresses (`// get user by id`).
- **Excusing Poor Code**: Writing comments instead of clean variable/function names.
- **Dead Code**: Commented-out lines (Git tracks history).
- **Changelog / Author Tags**: Use `git blame` and `git log`.
- **Non-English Comments**: All comments in source files MUST be in English.
