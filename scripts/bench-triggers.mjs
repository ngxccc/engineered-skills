#!/usr/bin/env node
// Quantitative trigger evaluation harness for engineered-skills.
// Validates evals/trigger-cases.json in --dry-run mode (default, 0 LLM tokens)
// and executes real headless probes via `agy -p` with --run on the target model.

import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function parseArgs(argv) {
  const opts = {
    run: false,
    model: "gemini-helium-medium",
    casesFile: join(root, "evals", "trigger-cases.json"),
    caseId: "",
    split: "",
    limit: 0,
    timeout: "60s",
    json: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--run") opts.run = true;
    else if (a === "--dry-run") opts.run = false;
    else if (a === "--model" && argv[i + 1]) opts.model = argv[++i];
    else if (a === "--cases" && argv[i + 1]) opts.casesFile = argv[++i];
    else if (a === "--case" && argv[i + 1]) opts.caseId = argv[++i];
    else if (a === "--split" && argv[i + 1]) opts.split = argv[++i];
    else if (a === "--limit" && argv[i + 1]) opts.limit = Number(argv[++i]) || 0;
    else if (a === "--timeout" && argv[i + 1]) opts.timeout = argv[++i];
    else if (a === "--json") opts.json = true;
    else if (a === "--help" || a === "-h") {
      console.log(
        [
          "Usage: bun scripts/bench-triggers.mjs [options]",
          "",
          "Options:",
          "  --dry-run           Validate cases against repo skills without calling agy (default)",
          "  --run               Execute trigger cases via `agy -p --output-format json`",
          "  --model <id>        Target model ID (default: gemini-helium-medium)",
          "  --case <id>         Run only one case ID",
          "  --split <name>      Filter cases by split field (e.g. borderline)",
          "  --limit <n>         Limit number of cases executed",
          "  --timeout <dur>     Per-case agy --print-timeout (default: 60s)",
          "  --json              Emit structured JSON output",
        ].join("\n"),
      );
      process.exit(0);
    }
  }
  return opts;
}

function getModelInvokedSkillSet() {
  const set = new Set();
  const dir = join(root, "skills");
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name.startsWith(".")) continue;
    const p = join(dir, entry.name, "SKILL.md");
    if (!existsSync(p)) continue;
    const txt = readFileSync(p, "utf8");
    const m = txt.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    if (!m) continue;
    const dmi = /^disable-model-invocation:\s*true\b/m.test(m[1]);
    if (!dmi) set.add(entry.name);
  }
  return set;
}

function readActivatedSkills(conversationId) {
  if (!conversationId) return [];
  const tp = join(
    homedir(),
    ".gemini",
    "antigravity-cli",
    "brain",
    conversationId,
    ".system_generated",
    "logs",
    "transcript.jsonl",
  );
  if (!existsSync(tp)) return [];
  const hits = new Set();
  for (const ln of readFileSync(tp, "utf8").split(/\r?\n/).filter(Boolean)) {
    try {
      const d = JSON.parse(ln);
      for (const tc of d.tool_calls || []) {
        const s = JSON.stringify(tc.args || tc);
        for (const m of s.matchAll(/skills\/([a-z0-9-]+)\/SKILL\.md/g)) {
          hits.add(m[1]);
        }
      }
    } catch {
      // Ignore malformed line
    }
  }
  return [...hits];
}

const opts = parseArgs(process.argv.slice(2));
const spec = JSON.parse(readFileSync(opts.casesFile, "utf8"));
const modelInvoked = getModelInvokedSkillSet();

const validationErrors = [];
for (const c of spec.cases) {
  if (c.expected && !modelInvoked.has(c.expected)) {
    validationErrors.push(
      `Case ${c.id}: expected skill '${c.expected}' is missing or disable-model-invocation: true`,
    );
  }
  for (const f of c.forbidden || []) {
    if (!modelInvoked.has(f)) {
      validationErrors.push(
        `Case ${c.id}: forbidden skill '${f}' is missing or disable-model-invocation: true`,
      );
    }
  }
}

let cases = opts.caseId ? spec.cases.filter((c) => c.id === opts.caseId) : spec.cases;
if (opts.split) cases = cases.filter((c) => c.split === opts.split);
if (opts.limit > 0) cases = cases.slice(0, opts.limit);

if (!opts.run) {
  const pos = spec.cases.filter((c) => c.type === "positive").length;
  const neg = spec.cases.filter((c) => c.type === "negative").length;
  console.log("=== Trigger Eval Suite (DRY RUN) ===");
  console.log(`Cases   : ${spec.cases.length} (${pos} positive, ${neg} negative)`);
  console.log(`Model   : ${opts.model} (override with --model)`);
  console.log(`Skills  : ${modelInvoked.size} model-invoked skills loaded`);
  if (validationErrors.length > 0) {
    console.error("Validation errors:");
    for (const e of validationErrors) console.error(`  - ${e}`);
    process.exit(1);
  }
  console.log("Validate: OK (all expected/forbidden skills exist and are model-invoked)");
  console.log("Run live: bun run bench-triggers -- --run --model gemini-helium-medium --limit 4");
  process.exit(0);
}

if (validationErrors.length > 0) {
  console.error("Cannot run due to invalid trigger cases:");
  for (const e of validationErrors) console.error(`  - ${e}`);
  process.exit(1);
}

let tp = 0;
let fn = 0;
let fp = 0;
let tn = 0;
const outcomes = [];

for (const c of cases) {
  const probePrompt = `Do not modify any files and do not execute long tasks. If a skill applies, read its SKILL.md first, then answer in one short sentence.\n\nRequest: ${c.prompt}`;
  const res = spawnSync(
    "agy",
    [
      "-p",
      probePrompt,
      "--model",
      opts.model,
      "--output-format",
      "json",
      "--print-timeout",
      opts.timeout,
      "--dangerously-skip-permissions",
    ],
    { cwd: root, encoding: "utf8", timeout: 90000 },
  );
  const lastJsonLine = (res.stdout || "")
    .trim()
    .split(/\r?\n/)
    .reverse()
    .find((l) => l.trim().startsWith("{"));
  let parsed = null;
  if (lastJsonLine) {
    try {
      parsed = JSON.parse(lastJsonLine);
    } catch {
      parsed = null;
    }
  }
  const activated = readActivatedSkills(parsed?.conversation_id);
  let verdict = "FAIL";
  if (c.type === "positive") {
    if (activated.includes(c.expected)) {
      tp++;
      verdict = "TP";
    } else {
      fn++;
      verdict = "FN";
    }
  } else {
    const forbiddenHits = (c.forbidden || []).filter((f) => activated.includes(f));
    const wrongHit = c.forbidden ? forbiddenHits.length > 0 : activated.length > 0;
    if (wrongHit) {
      fp++;
      verdict = "FP";
    } else {
      tn++;
      verdict = "TN";
    }
  }

  outcomes.push({
    id: c.id,
    type: c.type,
    expected: c.expected,
    activated,
    verdict,
    inputTokens: Number(parsed?.usage?.input_tokens || 0),
    cacheReadTokens: Number(parsed?.usage?.cache_read_tokens || 0),
    outputTokens: Number(parsed?.usage?.output_tokens || 0),
  });
  if (!opts.json) {
    console.log(
      `[${verdict}] ${c.id.padEnd(26)} expected=${String(c.expected ?? "none").padEnd(28)} got=[${activated.join(",")}]`,
    );
  }
}

const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;
const fpr = fp + tn > 0 ? fp / (fp + tn) : 0;

const summary = {
  model: opts.model,
  casesRun: outcomes.length,
  tp,
  fn,
  fp,
  tn,
  precision: Number((precision * 100).toFixed(1)),
  recall: Number((recall * 100).toFixed(1)),
  f1: Number((f1 * 100).toFixed(1)),
  falseTriggerRate: Number((fpr * 100).toFixed(1)),
  outcomes,
};

if (opts.json) {
  console.log(JSON.stringify(summary, null, 2));
} else {
  console.log("");
  console.log(
    `Summary (${opts.model}): Precision=${summary.precision}%  Recall=${summary.recall}%  F1=${summary.f1}%  FalseTrigger=${summary.falseTriggerRate}% (TP=${tp} FN=${fn} FP=${fp} TN=${tn})`,
  );
}
