---
name: principle-explain-the-number
description: "Before trusting, reporting, or acting on any metric, speedup, or benchmark, name the limiting factor, rule out noise, and prove the measurement reflects the real work."
category: engineering
status: stable
disable-model-invocation: true
---

# Explain the Number

Do not report or act on a number until you can explain what bounds it.

- Name the limiting factor (CPU, I/O wait, lock contention, network, load generator saturation, GC) before optimizing or declaring a win.
- Prove the work actually happened: rule out dead-code elimination, cache hits, skipped validation, or fast error rejections.
- Separate signal from run-to-run noise by comparing repeated alternating runs (median and range), not a single cherry-picked trial.
- Pair this with `/benchmark-checklist` whenever shipping a performance claim or choosing between options.
