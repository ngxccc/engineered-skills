---
name: principle-prove-it-works
description: "Verify every change by inspecting the real artifact directly (running the real path, checking output/state/diff). Reject proxies like mtimes, caches, self-reports, or 'it compiles'."
category: engineering
status: stable
disable-model-invocation: true
---

# Prove It Works

Verify against the real artifact directly, never a proxy.

- Reject proxies: file timestamps, cached build outputs, mock-only passes, dry-run names, model self-reports, or "it compiles".
- Exercise the actual user or runtime path, inspect real side effects (files written, DB rows, HTTP payloads, exit codes), and cite the exact command and output.
- When a check behaves unexpectedly, suspect your observation method or harness first before blaming the system under test.
- Capture reusable checks as a deterministic script whenever the proof will run more than once.
- Report unverified steps explicitly rather than rounding them up to "done".
