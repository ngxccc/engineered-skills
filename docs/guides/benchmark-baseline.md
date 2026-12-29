# Benchmark Baseline and Methodology

Record of the 2026-12-29 benchmark baseline for the `engineered-skills` Antigravity (`agy`) plugin so future optimizations can be compared apples-to-apples.

## Methodology

We track four separate measurements instead of one collapsed score:

1. **Static always-on overhead (0 LLM tokens):** measures bytes and tokens injected on every turn (`<skills>` lines for `model-invoked` skills, `rules/AGENTS.md`, and `hooks/session-start.mjs --format agy`). Skills with `disable-model-invocation: true` are excluded because `agy` omits them from `<skills>`.
   - Offline tokenizers via ephemeral `uv run --no-project`: `google-genai[local-tokenizer]` (`gemini-2.5-flash` using `gemma3`) plus `tiktoken` (`o200k_base`, `cl100k_base`).
   - Why not `gemini-helium-*` offline? In `google-genai` `_local_tokenizer_loader.py`, offline `LocalTokenizer` only ships `gemma3` (`gemini-2.0-*`, `gemini-2.5-*`, `gemini-3-pro/flash-preview`) and `gemma4` (`gemini-3.1-flash-lite`, `gemini-3.1-pro-preview`, `gemini-3.5-flash`). Antigravity's `gemini-helium-high` / `gemini-helium-medium` counts must be collected live from `agy -p --output-format json` server-reported `usage`.
2. **Local transcript telemetry (0 LLM tokens):** `bun run telemetry` parses `~/.gemini/antigravity-cli/brain/*/.system_generated/logs/transcript.jsonl`.
   - Verified field semantics: `input_tokens` is **uncached new input only**; `total_prompt = input_tokens + cache_read_tokens`.
   - Effective input formula: `effective_input = uncached_input + cache_discount * cache_read_tokens` (default `cache_discount = 0.1`).
   - Separates repo-edit conversations (writes to `engineered-skills/skills/*`) from normal usage sessions.
3. **Net ROI benchmark (2 layers):** `bun run bench-roi`
   - **Layer 1 (deterministic, 0 LLM tokens):** compares script output size against the raw files an agent would otherwise read (`repo-readiness`, `agent-audit`, `brain-index --check`).
   - **Layer 2 (`--ab`, live `agy -p`):** alternates plugin OFF vs ON on the target model (default `gemini-helium-medium`), checks objective pass/fail regexes, computes `median ± IQR`, and restores the plugin's original enabled state in `finally`.
4. **Trigger evaluation:** `bun run bench-triggers` runs `evals/trigger-cases.json` against `agy -p --output-format json`, inspecting each run's `transcript.jsonl` tool calls to compute Precision, Recall, F1, and False Trigger Rate.
   - Default split (20 cases): 14 positive + 6 negative core regression cases.
   - `borderline` split (12 unseen cases): 6 natural/slang positive + 6 trigger-adjacent negative cases whose wording is not copied from `rules/AGENTS.md`.

### Reproducible Commands

```bash
# 1. Local telemetry (all models, or filter to Gemini Helium)
bun run telemetry
bun run telemetry -- --model gemini-helium

# 2. Layer 1 ROI (deterministic, 0 LLM tokens)
bun run bench-roi

# 3. Layer 2 A/B ROI on Gemini Helium
bun run bench-roi -- --ab --model gemini-helium-medium --runs 3
bun run bench-roi -- --ab --model gemini-helium-high --runs 3

# 4. Trigger suite (validate free, then run core or borderline split)
bun run bench-triggers
bun run bench-triggers -- --run --model gemini-helium-medium
bun run bench-triggers -- --run --split borderline --model gemini-helium-medium
```

## Baseline Results (2026-12-29)

Environment: `bun 1.5.0`, plugin `engineered-skills` `1.0.0` (58 skills: 32 `model-invoked`, 26 `user-invoked` with `disable-model-invocation: true`, 1 rule `AGENTS`, 1 hook `engineered-skills`).

### 1. Static Always-On Overhead (Before vs After Optimization)

| Component                                    | Before bytes | Before Gemini 2.5 |  After bytes | After Gemini 2.5 | After `o200k` | After `cl100k` |
| :------------------------------------------- | -----------: | ----------------: | -----------: | ---------------: | ------------: | -------------: |
| `model-invoked` (32 skills)                  |     11,188 B |         2,781 tok |     10,406 B |    **2,611 tok** |     2,422 tok |      2,367 tok |
| └ `dashboard-ui` line                        |      1,277 B |           312 tok |        495 B |      **142 tok** |       137 tok |        144 tok |
| `rules/AGENTS.md`                            |        961 B |           272 tok |      1,140 B |      **315 tok** |       296 tok |        298 tok |
| `hook session-start` (no `brain/`)           |        440 B |           125 tok |          0 B |        **0 tok** |         0 tok |          0 tok |
| `hook session-start` (with `brain/index.md`) |          n/a |               n/a |         70 B |           19 tok |        16 tok |         16 tok |
| **TOTAL combined (no `brain/`)**             | **12,591 B** |     **3,179 tok** | **11,547 B** |    **2,927 tok** | **2,718 tok** |  **2,665 tok** |

Notes:

- `user-invoked` (26 skills, `disable-model-invocation: true`) = `7,299 B` / `1,904` Gemini 2.5 tok, excluded from `<skills>` by `agy` (0 tok always-on).
- Reference comparison: `mcp-gate/rules/AGENTS.md` = `4,694 B` / `1,541` Gemini 2.5 tok (`1,407` `o200k`, `1,378` `cl100k`).
- `dashboard-ui` description shrank by **170 Gemini 2.5 tok (-54.5%)** while keeping Vietnamese + English triggers.
- `hook session-start` (`--format agy`) shrank by **125 Gemini 2.5 tok (-100%)** when no `brain/index.md` exists.
- `rules/AGENTS.md` grew by `+179 B` (`+43` Gemini 2.5 tok) to add an explicit skip gate for small one-step tasks and narrow `principle-explain-the-number`.
- Tokenizer observations: `bytes/4` underestimated Markdown/symbol-heavy files (`mcp-gate` 1,174 est vs 1,541 actual), while `cl100k_base` overcounted Vietnamese (`dashboard-ui` before: 419 vs 312 on Gemini 2.5). `o200k_base` tracked Gemini 2.5 most closely.

### 2. Local Transcript Telemetry

Snapshot across 29 local conversations (28 normal, 1 repo-edit excluded), 2,216 model steps:

| Scope                      | Steps | Uncached input |     `cache_read` | Cache hit | Mid-session misses |
| :------------------------- | ----: | -------------: | ---------------: | --------: | -----------------: |
| All local conversations    | 2,216 |     27,885,493 |      277,774,293 | **90.9%** |                154 |
| `gemini-helium-high`       |   495 |      5,145,689 | n/a (see script) | **93.8%** |                 17 |
| `gemini-4-hydrogen-medium` |   914 |     16,168,787 |              n/a |     86.8% |                101 |
| `gemini-3.8-flash-high`    |   576 |      4,773,338 |              n/a |     94.1% |                 24 |
| `gemini-4-hydrogen-high`   |    80 |        691,519 |              n/a |     92.5% |                  4 |
| `gemini-4-neon-high`       |    24 |        150,043 |              n/a |     86.6% |                  0 |
| `claude-sonnet-4-6`        |    19 |        175,059 |              n/a |     75.8% |                  3 |
| `gemini-helium-medium`     |     2 |         31,211 |              n/a |     47.1% |                  1 |

Skill utilization in normal sessions before plugin adoption: 4 active (`diagnosing-bugs`, `grilling`, `dashboard-ui`, `tdd`), 28 cold (~2,292 est tok/turn). False-trigger proxies: `read-and-abandon=5`, `redundant reload=1`, `correction after skill=0`. Re-run `bun run telemetry -- --since-days 7` after a week of real plugin usage before demoting any skill to `disable-model-invocation: true`.

### 3. Net ROI Benchmark

**Layer 1 (script output vs raw files, `bytes/4`, 0 LLM tokens):**

| Check                            |  Script | Raw files |     Ratio |  Est saved |
| :------------------------------- | ------: | --------: | --------: | ---------: |
| `repo-readiness`                 | 375 tok | 3,400 tok |  **9.1x** | ~3,025 tok |
| `agent-audit`                    |  88 tok | 4,250 tok | **48.3x** | ~4,162 tok |
| `brain-index --check` (12 notes) |  16 tok | 1,446 tok |   **89x** | ~1,430 tok |

**Layer 2 live A/B smoke test (`repo-readiness-self`, `gemini-helium-medium`, `n=1`, `d=0.1`):**

| Arm                   | Pass | Uncached input |         `cache_read` |              Output | `effective_input` |           Duration |
| :-------------------- | :--: | -------------: | -------------------: | ------------------: | ----------------: | -----------------: |
| Plugin OFF            | 1/1  |         28,319 |               72,349 |               3,652 |            35,554 |              25.5s |
| Plugin ON             | 1/1  |         27,589 |               52,922 |               2,143 |        **32,881** |          **16.1s** |
| **Delta (ON vs OFF)** | same |       **-730** | **-19,427 (-26.9%)** | **-1,509 (-41.3%)** |  **-2,673 saved** | **-9.4s (-36.9%)** |

Caveat: `n=1` is a smoke check, not a statistically stable median. Run `--runs 3` before making regression claims on small deltas.

### 4. Trigger Evaluation (`gemini-helium-medium`)

| Split               |              Cases | Precision |   Recall |       F1 | False Trigger | Notes                                                                                                                                                                                      |
| :------------------ | -----------------: | --------: | -------: | -------: | ------------: | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Core (2026-12-29)   | 20 (14 pos, 6 neg) |  **100%** | **100%** | **100%** |        **0%** | Every positive loaded only the expected skill; every negative returned `[]`.                                                                                                               |
| Borderline (unseen) |  12 (6 pos, 6 neg) |  **100%** | **100%** | **100%** |        **0%** | All 6 positives hit only the expected skill (including Vietnamese slang). 5/6 negatives returned `[]`; `neg-borderline-vi-api-field` avoided `dashboard-ui` (`TN`) and read `[implement]`. |

Fix recorded before core run: `neg-dashboard-not-backend` previously avoided `dashboard-ui` (`TN`) but eagerly loaded `[skill-router, implement, principle-explain-the-number]`. After adding the skip gate and narrowing `principle-explain-the-number` in `rules/AGENTS.md`, it returned `[]`.

Caveat: in the 20-case core split, 2 negative cases (`neg-dashboard-not-backend`, `neg-formal-not-simple-test`) overlap explicit examples in `rules/AGENTS.md`. Use the `borderline` split to measure generalization on unseen phrasing.

## Limits

- `google-genai` `LocalTokenizer` emits `ExperimentalWarning` (text-only tokenization) and does not match Antigravity's private `gemini-helium-*` tokenizer exactly.
- Static overhead ignores harness system prompt wrappers and actual provider cache-discount pricing tiers (we report `d=0.1` alongside raw uncached and `cache_read` counts).
- Layer 2 A/B results fluctuate run-to-run; always inspect `median ± IQR` with `n >= 3` and verify pass rates before trusting token deltas.

## Comparison Log (append future runs here)

| Date       | Change                                                                                      | Static Gemini 2.5 | Core Trigger F1 / FPR | Borderline F1 / FPR | `repo-readiness-self` Delta (`eff_in`, `n`) |
| :--------- | :------------------------------------------------------------------------------------------ | ----------------: | --------------------: | ------------------: | ------------------------------------------: |
| 2026-12-29 | Baseline (trim `dashboard-ui`, empty `agy` `session-start`, skip gate in `rules/AGENTS.md`) |         2,927 tok |             100% / 0% |           100% / 0% |                              -2,673 (`n=1`) |
