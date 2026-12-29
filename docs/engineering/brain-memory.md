# Brain Memory

## What it does

`brain-memory` gives agents a plain-Markdown persistent memory vault under `brain/`, modeled on `poteto/brainmaxxing`. It covers four workflows: **Recall** (read `brain/index.md` first), **Reflect** (capture end-of-session lessons), **Ruminate** (mine history for missed corrections), and **Meditate** (audit, prune, and promote recurring rules into lint/CI checks).

It ships a zero-dependency helper script (`scripts/rebuild-brain-index.mjs`) that initializes `brain/` and keeps `brain/index.md` synchronized with every note in the vault.

## When to reach for it

- Starting work in a repo that already keeps a `brain/` vault.
- Saving a hard-won debugging lesson or user preference right after correcting an agent mistake.
- Periodically cleaning stale notes and moving repeat mechanical rules into automated checks.

## Common questions

**How is it different from `docs/standards/` or `GLOSSARY.md`?**

`docs/standards/` holds binding team rules enforced during review, and `GLOSSARY.md` defines domain vocabulary. `brain/` is the agent's evolving cross-session memory of codebase gotchas, lessons, and working principles, which `/retro` and `meditate` gradually promote into hard checks or standards.

**Is `brain/` safe to commit to git?**

Yes, provided you never write secrets, credentials, or raw chat dumps into it. Every note is plain Markdown and works as an Obsidian vault out of the box.

## It's working if

- `node scripts/rebuild-brain-index.mjs brain --check` exits `0` with zero orphan notes.
- Codebase notes carry `As of <repo>@<sha> (<YYYY-MM-DD>)` stamps instead of timeless claims.
- Repeat mechanical mistakes migrate out of `brain/` into lint rules, types, or tests.
