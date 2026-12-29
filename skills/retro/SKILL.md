---
name: retro
description: "Conduct a retrospective on a coding session."
disable-model-invocation: true
category: engineering
status: stable
---

The user has asked for a **retrospective**. You are suggesting improvements to the coding agent's **environment** to improve future runs.

## Steps

1. Call the Skill tool with `writing-for-agents` for the writing style guide.

2. Read the primary sources for the session the user specifies. This may mean searching through session logs on this machine. If the user doesn't specify a session, default to the current one.

3. Look for candidates for improvement in these categories.

- **Navigation**: how easy was it for the agent to find the right files? Are there hidden dependencies between files? Would a **navigation pointer** make it easier? _Use when_ the session took a long time to find a piece of information.
- **Automated checks**: are there automated checks that could catch errors the agent made? Linting, typing, tests, filesystem linters? Read the repo's own check command first (its `package.json`/build-tool `lint`/`check` scripts, its CI workflow), so a check that already exists but sits unwired or silently broken is the finding, not a reinvention. A repo with no **guardrail** (no pre-commit hook and no CI job running its lint/typecheck/test command) is itself a finding: an un-linted repo is a standing missed opportunity, not a neutral default. _Use when_ the agent made a mistake an automated check could have caught, or the repo has no guardrail at all.
- **Coding standards**: should the **reviewer agent** be given a new rule to enforce? Should an existing rule be removed or clarified? Classify the violation first: a **mechanical** one (a fixed syntactic pattern, a banned API, an import shape, a file-location rule) gets a deterministic check, full stop: a custom rule in the repo's own linter, a new pre-commit hook, or a new CI job, whichever the repo's language and existing guardrail make cheapest. Default to building the check over writing the rule. Reserve `CODING_STANDARDS.md` for genuine **judgement calls** (cross-file consistency, "matches the surrounding style," anything no guardrail could ever substitute for). _Use when_ the reviewer agent failed to catch a mistake.
- **Global AGENTS.md**: are there any steering instructions that should be moved to coding standards (or automated checks) instead? _Use when_ the AGENTS.md file is particularly large - in the repo OR the user's global scope.
- **Tool economy**: did the agent make expensive tool calls that could be streamlined? Is there any custom tooling (CLI's, MCP's) that is particularly token-inefficient? Also read [../principle-build-the-lever/SKILL.md](../principle-build-the-lever/SKILL.md): if a manual edit or migration pattern repeated more than once, propose a deterministic script or codemod rather than another text instruction. _Use when_ the agent made an expensive tool call or repeated manual work.
- **No-ops**: look for instructions in steering files that don't modify the agent's behavior. _Use when_ the steering files are large and unwieldy.
- **Information access**: look for opportunities to increase the agent's access to information. Teeing dev server logs, readonly access to third-party services. _Use when_ an essential piece of information was not available to the agent.

4. **For every repeat mistake class, enforce at the highest level that works:**

   Assume every future contributor is an agent that sees only the files it opened and copies the nearest example. Escalate in strict order, only drop to a lower level when higher levels cannot express the constraint:

   1. **Architecture**: give each piece of state one owner (SSOT), hide internals so wrong imports fail, and delete legacy/parallel paths an agent would copy.
   2. **Types, Lint, or CI check**: make invalid states unrepresentable in types, or add a lint/CI check whose error message names the exact file, type, or helper to use instead.
   3. **Behavior test**: add or tighten a test that fails when the behavior breaks and still passes when only internals change.
   4. **Docs or standards last** (`docs/standards/` or `CODING_STANDARDS.md`, never `AGENTS.md`): reserve prose rules for genuine judgement calls that no check can enforce.

5. **Prove each new check & keep the rule-to-enforcer table:**
   - Before finalizing any accepted check, prove it fails on a real past mistake from the session (or a minimal reproduction of it) and passes on the fixed state.
   - Maintain a `Rule → Enforcer` table in `AGENTS.md` or `docs/standards/` pairing each recurring rule with what enforces it; drop any prose rule once architecture or types make the mistake impossible.

6. Present these candidates to the user, in order of severity, naming the mistake evidence, the chosen enforcement level, and why any higher level could not be used.

7. **Script and automate only after a clean run.** For recurring manual steps found in the session, follow **Watch -> Correct -> Save -> Automate**: run the procedure once cleanly, extract fixed steps into a script in `scripts/`, save the skill with `when` / `steps` / `never` / `proof`, and only then wire a schedule or CI trigger (event-based first, hourly ceiling max). When auditing the broader setup across many skills or timers, hand off to `/agent-audit` or `repo-readiness`.

## Reference

### Implementation vs Review

Remember that all work goes through two stages: implementation and review. The implementation agent has the most **context pressure**. They are responsible for exploration, writing code, and debugging failures.

The review agent has the least context pressure - it receives a diff, so no exploration needed. It often does not need to write code or debug.

This means that the review agent should be responsible for imposing coding standards, not the implementation agent.

### Files

You have access to several files in the repo:

- `CLAUDE.md`/`AGENTS.md`: these files are pushed to the context window of any agent working in this repo. They should be used incredibly sparingly, usually only for **navigation pointers** to other files.
- `CODING_STANDARDS.md`: this file is read during review, not implementation. Add **navigation pointers** to docs folders if the standards file gets more than 1,000 lines long.
- Docs: use docs as references files, pointed to by other files. Look for existing docs before writing new ones.
- Skills: use skills for docs (since their description goes into the agent's context window), or for user-invoked commands. Follow the advice in the `writing-for-agents` skill.
