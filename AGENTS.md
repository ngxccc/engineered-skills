Skills live directly under `skills/<name>/SKILL.md` (flat layout, no bucket subfolders).

Each `SKILL.md` frontmatter requires:

- `name`: must match the `<name>` directory.
- `description`: concise trigger description.
- `category`: `engineering` | `productivity` | `misc`.
- `status`: `stable` | `beta` | `deprecated`.

Rules enforced by `npm run check-skills`:

- Every `status: stable` skill in `engineering` or `productivity` must have a link in `README.md` (`./skills/<name>/SKILL.md`) grouped under **User-invoked** or **Model-invoked**, and a docs page at `docs/<category>/<name>.md` with four H2 sections: `## What it does`, `## When to reach for it`, `## Common questions`, and `## It's working if`.
- `status: beta` and `status: deprecated` skills must not appear in `README.md`.
- Every user-invoked skill sets `disable-model-invocation: true` in `SKILL.md` frontmatter and `policy.allow_implicit_invocation: false` in `agents/openai.yaml`.
- [`ask-skills`](./skills/ask-skills/SKILL.md) maps every user-reachable skill and flow; update it whenever a user-reachable skill is added, renamed, removed, or changes flow.
- Run `npm run check-skills && npm run lint && go test ./...` after skill or CLI changes.
