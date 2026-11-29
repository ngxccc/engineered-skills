---
name: maintain-verification-skill
description: "Audit a project's local verification skill (verify-<app>) and feature map against source code and live execution, fixing doc/harness drift without editing product code. Use for /maintain-verification-skill or 'audit the verify skill'."
disable-model-invocation: true
category: engineering
status: stable
---

# Maintain a verification skill

Keep a project-local verification skill (`verify-<app>/`) and its `features/` map honest as the codebase changes. The unit of rigor is the **feature**: every mapped feature gets both a read-only source check and a live drive.

## Strict edit scope

- Edit **only** inside the verification skill's own directory (`SKILL.md`, `features/`, and its helper scripts).
- **Never edit product code.** If a mapped feature no longer works as documented, classify it as **doc drift** (update the map/harness to match intended behavior) or a **product regression** (report it; never weaken the journey or paper over it in docs).

## 1. Locate the target

Find the project-local verification skill (`<skills-dir>/verify-<app>/`, such as `.agents/skills/verify-*/`, `.claude/skills/verify-*/`, or `.cursor/skills/verify-*/`) containing `Launch`/`Drive` sections and a `features/` map.

## 2. Index hygiene

Read `features/README.md` and all sibling feature files. Flag and fix missing, extra, duplicate, or dead entries, and check for newly added user-facing routes, commands, or flows not yet mapped.

## 3. Source wave

Spawn parallel read-only subagents (one per feature file) to inspect how each user-facing feature currently works in source code, citing exact `file:line` references and flagging doc or selector drift.

## 4. Live pass

Execute the verification skill end-to-end in a real session: `Launch`, `Doctor`, drive every mapped feature live, capture surviving evidence, and run `Cleanup` (confirming evidence survives teardown).

## 5. Report outcome

Conclude with exactly one outcome:

- **`clean`**: full source and live coverage passed with no drift; no changes needed.
- **`changed`**: proven fixes applied to `SKILL.md`, `features/`, or verification helpers (and re-verified live).
- **`blocked`**: coverage could not finish or a fix could not be verified safely; state the exact blocker or product regression found.
