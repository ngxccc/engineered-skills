---
trigger_keywords: agent-audit, token-audit, cron-audit, skill-audit, bot-upkeep
name: agent-audit
description: Audit an AI agent and skills setup for token waste, skill sprawl (~100 ceiling), overlapping descriptions, bloated SKILL.md/AGENTS.md files, sub-hourly cron triggers, and fixed steps that should become deterministic scripts.
disable-model-invocation: true
category: engineering
status: stable
---

# Agent Audit

One upkeep pass that inspects all other skills, instruction files, and scheduled routines so token spend stays low and rules stay sharp.

## When

- Periodically (weekly or after adding several skills/automations).
- When agent quota burns fast, skills trigger inconsistently, or rules drift.
- After `/chief-of-staff` finishes a wave of runs.

## Steps

1. **Run the deterministic audit script first:**

   ```bash
   node <skill-dir>/scripts/audit-agent-setup.mjs <repo-path>
   ```

   Pass `--json` for structured output.

2. **Apply the 4-lever optimization order** to every finding and any user-described routines:
   1. **Cut:** retire unused routines, dead skills, and overlapping bots that do not justify maintenance cost.
   2. **Event (hourly ceiling max):** convert timer/polling loops to event triggers with noise filtering (e.g., webhook, PR event, specific sender). If no event exists, run no faster than once per hour.
   3. **Fresh context:** move recurring work out of long chats into an isolated subagent or fresh session so each run does not pay for stale history.
   4. **Script:** turn deterministic, unchanging steps (parsing, counting, diffing, config checks) into a checked-in script so the agent reads one summary line instead of re-executing every step.

3. **Check skill quality contract** on any skill you propose to create or revise (see `../writing-for-agents/SKILL.md`):
   - `when` (crisp trigger)
   - `steps` (ordered actions)
   - `never` (hard boundaries, e.g., never guess missing data)
   - `proof` (test output, file, link, or screenshot)

4. **Check trust graduation before automating.** Do not attach a recurring schedule to a skill until it passes a clean run from one short command (Watch -> Correct -> Save -> Automate).

5. **Present ranked candidates.** List each finding with severity, evidence path, chosen lever (Cut / Event / Fresh / Script), and expected token or reliability gain. Wait for user approval before deleting skills or changing workflow schedules.

## Never

- Never delete a skill or disable a CI workflow without explicit user confirmation.
- Never approve a polling schedule faster than hourly without documenting why no event trigger exists.
- Never add new skills when merging or sharpening existing ones solves the gap.

## Proof

- Exact stdout (or JSON) from `audit-agent-setup.mjs` with exit code.
- Before/after line counts, skill counts, or schedule frequencies for any change applied.
