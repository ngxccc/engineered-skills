# Sequence Verifiable Units

## What it does

`principle-sequence-verifiable-units` structures multi-step refactors, migrations, and stacked PRs so every unit lands in a verifiable state before moving on. Ported from `pstack`, it prevents large unreviewable piles of broken intermediate edits.

## When to reach for it

- Splitting a large migration, repo-wide rename, or multi-layer feature into atomic commits or sequential PRs.
- Sequencing edits inside `/implement` or `/implement-spec` so failures stay localized.

## Common questions

**How is it different from `/git-flow`?**

`/git-flow` handles branch naming, Conventional Commits formatting, and PR presentation. This principle governs how you slice and verify the work units themselves so every boundary stays green.

## It's working if

- Every intermediate commit or PR unit passes checks independently.
- Reviewers can follow the sequence top to bottom without untangling bundled unrelated changes.
