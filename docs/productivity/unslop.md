## What it does

`unslop` scans prose, documentation, specs, commit messages, and PR descriptions against 24 concrete anti-slop rules and rewrites them to be direct, concrete, and free of AI writing tropes while preserving meaning and intended tone.

## When to reach for it

Run `/unslop` on any drafted spec, README, ADR, PR body, or technical document before publishing or committing.

## Common questions

**How is `unslop` different from `no-comments`?**

`no-comments` operates on source code to strip ~99% of inline comments, dead commented blocks, and unverified lint/type suppressions. `unslop` operates on natural-language text (docs, specs, PR bodies, commit messages) to remove AI prose patterns.

**Why are the 24 rules numbered?**

Rule numbers are stable IDs so other skills or reviewers can cite specific violations by number without re-explaining the pattern.

## It's working if

- The rewritten text contains none of the 24 banned patterns (no AI vocabulary, no filler openers, no em-dash connectors, no generic conclusions).
- Every sentence states a concrete mechanism, actor, or number specific to the project.
