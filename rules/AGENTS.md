# Engineered Skills Auto-Router

Skip skills for small, clear, one-step tasks (typos, simple lookups, single-line fixes, adding a standard DB index or one unit test). Load `skill-router` only when the task spans multiple steps or you are unsure which skill fits:

- Check repo setup (strict lint, types, tests, E2E, CI/CD, hooks) -> `repo-readiness` (run its script first).
- Fuzzy or modest prompt -> `reframe` (sharpen vocabulary + lock a verification floor).
- Unfamiliar subsystem or "why is this like this?" -> `how` (`explain`, `why`, or `critique`).
- Repo has `brain/index.md` -> read it first via `brain-memory`.
- Edge-case logic or UI state exploration -> `property-testing` (incl. Bombadil); concurrency/pure-math core -> `formal-verify`; changing a shared contract or asking what could break -> `blast-radius` (leaf skills via `skill-router`).
- Multi-step implementation -> `principle-prove-it-works` (real artifacts only), `principle-sequence-verifiable-units`; reporting or trusting a metric/speedup/benchmark -> `principle-explain-the-number` (leaf skills via `skill-router`).
- User-invoked gates (`/setup-repo`, `/grill-with-docs`, `/qa-audit`, `/interrogate`, `/retro`, `/agent-audit`, `/chief-of-staff`): recommend the exact `/<skill>` with handoff context.
