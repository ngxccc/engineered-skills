# Agent Audit

## What it does

`/agent-audit` inspects an agent workspace and its skills repository to cut token waste and keep triggers reliable. It pairs a zero-dependency audit script (`scripts/audit-agent-setup.mjs`) with a four-lever optimization playbook: **Cut**, **Event (hourly max)**, **Fresh context**, and **Script**.

The script checks total skill count against the ~100-skill practical ceiling, flags bloated `SKILL.md` (>200 lines) and `AGENTS.md`/`CLAUDE.md` (>120 lines) files, detects overlapping skill descriptions, counts how many skills carry `scripts/`, proof/done-when gates, and `never` guardrails, and catches sub-hourly `cron:` schedules in `.github/workflows/`.

## When to reach for it

- Periodic upkeep after adding several skills or automations.
- When token usage or wake-up counts climb without matching output.
- When two skills start competing for the same task trigger.

## Common questions

**How is it different from `/retro`?**

`/retro` runs right after a coding session to turn mistakes from that session into architecture, type, lint, or test checks. `/agent-audit` steps back across the whole skills and automation setup to trim sprawl, replace frequent timers with events, isolate recurring runs, and extract fixed steps into scripts.

**Does it delete skills or edit workflows automatically?**

No. It runs read-only checks and presents ranked recommendations. Deletions and schedule edits wait for your approval.

**Why warn around 60 to 100 skills?**

Every always-loaded skill description competes for attention and context tokens. Past roughly 100 skills, overlapping triggers start degrading routing accuracy.

## It's working if

- `node scripts/audit-agent-setup.mjs <repo>` reports exact counts, overlaps, bloated files, and cron findings in under a second.
- Sub-hourly `cron:` schedules exit with code `1` so CI or review catches them.
- Each optimization recommendation names one of the four levers and cites concrete file paths.
