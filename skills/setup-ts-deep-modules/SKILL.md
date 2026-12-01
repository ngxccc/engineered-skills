---
name: setup-ts-deep-modules
description: Enforce deep-module boundaries in a TypeScript repo by inspecting the codebase, evaluating current boundary-checking options, and proving entry-point rules bite. User-invoked.
disable-model-invocation: true
category: engineering
status: beta
---

# Setup TS Deep Modules

Make every package in this repo a **deep module**: a lot of behaviour behind a small interface. A package's public surface is its **entry points**, the files at the package root, and everything in its subfolders is hidden. This skill inspects the repo, researches and proposes the best boundary-enforcement mechanism for the current stack, wires the rules in, and proves they fail on a deep import.

For the vocabulary (deep module, interface, seam, depth), run the `/architect` skill and use its language throughout.

## The shape this enforces

```
src/packages/
  <name>/
    index.ts        ← an entry point (public). Import this from outside.
    client.ts       ← another entry point. Packages may expose SEVERAL.
    lib/            ← implementation: hidden from outside, free to import each other.
    tests/          ← co-located tests + fixtures (a subfolder, so private).
```

The public surface is the package's **root files**, not one designated `index.ts`. By convention implementation lives in `lib/` and tests in `tests/`, giving every package the same two-folder shape. The rule itself is general: _anything_ in _any_ subfolder is private, so adding a subfolder should not require extending the boundary config.

Four rules, all `error`:

1. **Entry-point boundary**: code outside a package (app code or another package) may import only that package's entry points (its root files), never anything in its subfolders.
2. **Intra-package freedom**: a package's own files import each other freely.
3. **Tests through the entry points**: files under `<pkg>/tests/` may import any package's entry points and their own `tests/` fixtures, but never any package's subfolder internals (not even their own). Integration tests across packages are fine; deep imports are not.
4. **No cycles**: no dependency cycles across packages.

**Entry points, not a barrel.** Because the public surface is _every_ root file, a package can expose several small entry points (`index.ts`, `client.ts`, `server.ts`) instead of funnelling everything through one giant `index.ts`. Barrel files that re-export a whole subtree are discouraged; keep entry points small and hide implementation in subfolders.

Layering (which packages may depend on which) is a _different_ concern and is left as an empty/commented stub in the repo's config to fill in as needed.

## Steps

### 1. Inspect the codebase and stack

Read the repo before proposing any tool:

- **Package manager & workspace layout**: detect lockfile (`pnpm-lock.yaml`, `yarn.lock`, `bun.lockb`, `package-lock.json`), monorepo vs single-package layout, and `<packages-root>` (`src/packages`, `packages`, or existing convention).
- **Existing toolchain**: inspect `package.json`, `tsconfig.json`, linter/formatter configs, and monorepo configs to see what already runs in CI.
- **Existing boundary rules**: check whether workspace `exports`, compiler project references, or an existing linter/graph tool already enforces module boundaries. If one exists, plan to extend it instead of adding a second tool.

**Done when:** package manager, repo layout, packages root, and existing boundary tooling are known.

### 2. Evaluate and choose the enforcement mechanism

Do **not** hardcode or blindly install a preset package.

1. Check first if the repo's **native compiler/workspace capabilities** (such as workspace `package.json` `exports` + TypeScript project references) or an **already-installed tool** can enforce all four rules without extra dependencies.
2. If an external checker is needed, **search the web** for currently maintained TypeScript module-boundary / dependency-graph tools compatible with the detected stack, checking maintenance status, speed, and support for depth-based entry-point rules + test-boundary rules.
3. Present 2–3 concrete options to the user with trade-offs (native exports vs graph linter vs linter plugin) and a clear recommendation, then wait for confirmation before installing.

**Done when:** the user approves the enforcement mechanism for this repo.

### 3. Install and configure the chosen mechanism

Install any required devDependency using the detected package manager and configure the four rules (`entry-point boundary`, `intra-package freedom`, `tests through entry points`, `no cycles`) for `<packages-root>`. If a config file already exists, merge the rules in without overwriting existing settings, and report what changed.

**Done when:** the boundary rules are configured for `<packages-root>` and all four rules are active at error severity.

### 4. Wire it into the checks

- Add a `lint:boundaries` (or equivalent) script in `package.json` if the chosen mechanism needs a CLI command.
- Fold it into the repo's umbrella check command that already runs typecheck (e.g. `check`, `ci`, or `validate`). Do **not** loosen `tsconfig` or add bypass path aliases.
- If no umbrella script exists, add the boundary check script and tell the user to add it to CI.

**Done when:** the boundary check runs as part of the same check command as typecheck.

### 5. Prove the rules bite

This is the completion criterion for the whole skill; a config that doesn't fail on a violation is worthless.

- If `<packages-root>` already contains real packages, verify directly against an existing package (temporarily add a deep import into a package's subfolder from outside or from its tests, observe the failure, then revert).
- Only if `<packages-root>` has no packages yet, create a temporary `<packages-root>/example/` (`index.ts` delegating to `lib/impl.ts`, plus `tests/example.test.ts` importing `../index`), prove the check passes, temporarily add a deep import to `../lib/impl` and prove it fails, then delete `<packages-root>/example/` unless the user explicitly asks to keep a starter template.

1. Run the boundary check. It must **pass** (or report only pre-existing violations you explicitly list).
2. Temporarily introduce one deep-import violation. Run the boundary check again; it must **fail** on the boundary rule.
3. Revert the temporary change (and delete any temporary `example/` directory). Run once more; it must return to the clean baseline.

**Done when:** you have observed a pass, then a fail on the deep import, then a clean revert, with no temporary `example/` boilerplate left behind.

### 6. Document the convention

Write a `README.md` **in the packages folder** (`<packages-root>/README.md`), next to the packages it governs, covering: the `<packages-root>/<name>/` layout (entry points at the root, `lib/` for implementation, `tests/` for tests), "import only through a package's entry points (its root files)", and how to run the boundary check. **Discourage barrel files** explicitly; expose several small entry points instead of re-exporting a whole subtree through one index. Keep it to the copy-me snippet plus the four rules in one paragraph each.

Then add a **context pointer** to it from the repo's agent-instructions file (`AGENTS.md` or `CLAUDE.md`, creating `AGENTS.md` if neither exists). One line is enough, e.g. `Packages are deep modules; see [<packages-root>/README.md](./<packages-root>/README.md) before adding or importing one.` This is what makes an agent discover the boundary rule instead of tripping over it.

**Done when:** `<packages-root>/README.md` exists and discourages barrels, and the repo's `AGENTS.md`/`CLAUDE.md` links to it.

## Notes

- Prefer relative-depth or group-matching rules (`$1` back-references or package `exports`) over per-package allowlists so adding a new package never requires editing boundary config.
- Public vs private is decided by **depth** (or explicit `exports` in workspace packages): a package's root files are entry points; anything in a subfolder is private.
- Packages are **flat**: one tier of immediate children under `<packages-root>`. A package's internals may nest as deep as you like; a package may not contain another package.
