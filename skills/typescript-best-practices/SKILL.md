---
trigger_keywords: typescript-best-practices, typescript, type-safety, discriminated-unions, branded-types
name: typescript-best-practices
description: Enforce strict TypeScript type-system and boundary discipline when reading or writing .ts and .tsx files. Use whenever authoring, reviewing, or refactoring TypeScript code.
category: engineering
status: stable
---

# TypeScript Best Practices

Use the type system to make invalid states unrepresentable at compile time rather than treating TypeScript as annotated JavaScript.

## Core Rules

1. **Discriminated unions over property bags:** model distinct states with a literal discriminant (`kind: "loading" | "ready" | "error"`) instead of optional fields that allow contradictory combinations.
2. **Branded types for domain IDs:** brand primitives (`type UserId = string & { readonly __brand: "UserId" }`) so mismatched identifiers fail at compile time.
3. **`unknown` over `any`:** treat unparsed external data as `unknown` and narrow before use; never disable checking with `any`.
4. **No unsafe `as` casts:** avoid `as Type` assertions that silence the compiler; validate or narrow instead.
5. **Narrowing hierarchy:** prefer `switch` on a discriminant > `in` operator > `typeof`/`instanceof` > user-defined type guards.
6. **Exhaustiveness checking:** add `const _exhaustive: never = value;` in default branches so new union variants break at compile time.
7. **`satisfies` over `as`:** validate object literals against a type with `satisfies` to preserve literal inference.
8. **Boundary validation:** parse and validate untrusted inputs (HTTP, env, JSON, IPC) at system boundaries (e.g., Zod) so internal code trusts the resulting types.
9. **Constructive modeling:** build types that encode invariants directly (e.g., `[T, ...T[]]` for non-empty arrays) instead of checking `.length > 0` everywhere.

## Deterministic Enforcement

Pair prose rules with compiler and linter gates so agents cannot bypass them:

- `tsconfig.json`: enable `strict`, `noUncheckedIndexedAccess`, and `exactOptionalPropertyTypes`.
- `oxlint`: enable `typescript/no-explicit-any` and `typescript/no-unsafe-type-assertion` (or `consistent-type-assertions`).
