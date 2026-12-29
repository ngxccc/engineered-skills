---
trigger_keywords: research, primary-sources, investigation, documentation-sweep
name: research
description: Investigate a question against high-trust primary sources and capture the findings as a Markdown file in the repo. Use when the user wants a topic researched, docs or API facts gathered, or reading legwork delegated to a background agent.
category: engineering
status: stable
disable-model-invocation: true
---

# Research

Dispatch a **background agent** with a fresh context window to investigate while you keep working.

## Steps

1. **External or technical questions:** investigate **primary sources** (official docs, source code, specs, first-party APIs), not secondary write-ups. Trace every claim to its owning source.
2. **Repo decision and history questions:** answer from the record (`git log -S`, `git log -p`, PRs, issues), not by guessing from current code. Cite authors, mark inferences explicitly, and state what the record does not answer.
3. Write findings to a single Markdown file, citing each claim's source (URL, commit SHA, PR/issue number, or `file:line`).
4. Save it where the repo already keeps research notes, or choose a sensible path and report it.
