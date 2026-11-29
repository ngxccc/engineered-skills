## What it does

`benchmark-checklist` vets performance measurements before you report or act on them. It requires writing down the target claim, checking host load (`uptime`, `nproc`), and answering 7 empirical questions (limiter/profiler, production tuning parity, system limits, error counts, alternating 5x repeatability, user-visible relevance, and verifying the work actually ran).

## When to reach for it

Run `/benchmark-checklist` whenever you run a benchmark, compare libraries/configs, or report a measured speedup or performance regression.

## Common questions

**How does this relate to `docs` benchmark reports?**

`benchmark-checklist` vets the measurement methodology and run evidence; `docs` (`benchmark-report-layout.md`) validates the final Markdown report structure.

**Can I use it for a quick ballpark?**

Yes. For a quick ballpark, one run is enough if you state it is a single run and still check questions 4 (errors/correctness) and 7 (work actually happened). Comparing options is never a ballpark.

## It's working if

- Every performance claim is backed by an explicit host/script check and answers to all 7 questions from real runs.
- Unverified micro-benchmarks, untuned defaults, or error-fast-path artifacts are caught before reporting.
