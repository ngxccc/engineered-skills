# Explain the Number

## What it does

`principle-explain-the-number` stops agents from trusting misleading benchmarks or speedups. Ported from `pstack`, it requires naming the limiting factor, proving the real work ran, and ruling out noise before citing or acting on any performance metric.

## When to reach for it

- Interpreting latency drops, throughput gains, token reductions, or benchmark regressions.
- Reviewing PR claims like "40% faster" without profiling or variance evidence.

## Common questions

**How is it different from `/benchmark-checklist`?**

`/benchmark-checklist` is the full 7-question vetting procedure. This principle is the compact guard that forces an explanation of the limiter and proof of real work before trusting any number.

## It's working if

- Every reported speedup names the bottleneck that bounded the baseline.
- Fast error paths, cache shortcuts, and single noisy runs are ruled out before declaring a win.
