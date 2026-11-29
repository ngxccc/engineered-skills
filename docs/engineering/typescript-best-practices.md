## What it does

`typescript-best-practices` enforces compile-time type safety and runtime boundary validation whenever agents read, write, or refactor `.ts` and `.tsx` files. It covers discriminated unions, branded domain IDs, `unknown` over `any`, eliminating `as` casts, `satisfies`, `never` exhaustiveness checks, boundary parsing, constructive types, and matching `tsconfig.json`/`oxlint` compiler gates.

## When to reach for it

Model-invoked automatically on TypeScript tasks, or invoke `/typescript-best-practices` when reviewing or tightening `.ts`/`.tsx` modules.

## Common questions

**How does this pair with `setup-ts-deep-modules`?**

`typescript-best-practices` governs type design inside modules; `setup-ts-deep-modules` enforces module import boundaries via `dependency-cruiser`.

**Does it rely only on prompt rules?**

No. It explicitly pairs the type patterns with `tsconfig.json` (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`) and `oxlint` rules so invalid types fail at build/lint time.

## It's working if

- Domain states use discriminated unions with `never` exhaustiveness checks instead of optional-property bags.
- External boundaries parse `unknown` payloads into validated types with zero `any` or unsafe `as` casts.
