#!/usr/bin/env node
// Two-layer ROI benchmark for engineered-skills:
// - Layer 1 (default, 0 LLM tokens, deterministic): compares compact script outputs
//   against raw repository files an agent would otherwise read.
// - Layer 2 (--ab): runs headless A/B evals via `agy -p --output-format json` on the
//   chosen model (default: gemini-helium-medium) comparing plugin OFF vs ON using
//   exact server-reported usage tokens and objective verification regexes.

import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function parseArgs(argv) {
  const opts = {
    ab: false,
    dryRun: false,
    model: "gemini-helium-medium",
    runs: 3,
    task: "",
    cacheDiscount: 0.1,
    timeout: "120s",
    tasksFile: join(root, "evals", "roi-tasks.json"),
    json: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--ab") opts.ab = true;
    else if (a === "--dry-run") opts.dryRun = true;
    else if (a === "--model" && argv[i + 1]) opts.model = argv[++i];
    else if (a === "--runs" && argv[i + 1]) opts.runs = Math.max(1, Number(argv[++i]) || 1);
    else if (a === "--task" && argv[i + 1]) opts.task = argv[++i];
    else if (a === "--cache-discount" && argv[i + 1]) opts.cacheDiscount = Number(argv[++i]);
    else if (a === "--timeout" && argv[i + 1]) opts.timeout = argv[++i];
    else if (a === "--tasks" && argv[i + 1]) opts.tasksFile = argv[++i];
    else if (a === "--json") opts.json = true;
    else if (a === "--help" || a === "-h") {
      console.log(
        [
          "Usage: node scripts/bench-roi.mjs [options]",
          "",
          "Layer 1 (default, 0 LLM tokens):",
          "  Compares script outputs vs raw files an agent would read.",
          "",
          "Layer 2 (--ab, real agy -p evals):",
          "  --ab                    Run A/B benchmark (plugin disabled vs enabled)",
          "  --dry-run               Print planned A/B matrix without calling agy",
          "  --model <id>            Model ID (default: gemini-helium-medium)",
          "  --runs <n>              Repetitions per arm per task (default: 3)",
          "  --task <id>             Run only one task ID from evals/roi-tasks.json",
          "  --cache-discount <f>    Billing weight for cache_read_tokens (default: 0.1)",
          "  --timeout <dur>         Per-run agy --print-timeout (default: 120s)",
          "  --json                  Emit structured JSON output",
        ].join("\n"),
      );
      process.exit(0);
    }
  }
  return opts;
}

function byteLen(s) {
  return Buffer.byteLength(s, "utf8");
}

function readFilesBytes(relPaths) {
  let total = 0;
  let found = 0;
  for (const rel of relPaths) {
    const p = join(root, rel);
    if (existsSync(p)) {
      total += byteLen(readFileSync(p, "utf8"));
      found++;
    }
  }
  return { total, found };
}

function runScriptText(args) {
  const res = spawnSync(process.execPath, args, {
    cwd: root,
    encoding: "utf8",
    timeout: 15000,
  });
  return `${res.stdout || ""}${res.stderr || ""}`;
}

function runLayer1(opts) {
  const rows = [];

  // 1. repo-readiness script vs typical config files an agent reads
  const readinessOut = runScriptText([
    join(root, "skills/repo-readiness/scripts/check-readiness.mjs"),
    root,
  ]);
  const readinessRaw = readFilesBytes([
    "package.json",
    "AGENTS.md",
    "go.mod",
    ".github/workflows/ci.yml",
    ".github/workflows/release.yml",
    ".oxlintrc.json",
    "oxlint.json",
    "scripts/check-skills.mjs",
    "scripts/check-frontmatter.mjs",
  ]);
  rows.push({
    check: "repo-readiness",
    scriptBytes: byteLen(readinessOut),
    rawBytes: readinessRaw.total,
    rawFiles: readinessRaw.found,
  });

  // 2. agent-audit script vs reading every SKILL.md frontmatter + AGENTS.md
  const auditOut = runScriptText([
    join(root, "skills/agent-audit/scripts/audit-agent-setup.mjs"),
    root,
  ]);
  let allSkillFmBytes = 0;
  let skillCount = 0;
  const skillsList = spawnSync("git", ["ls-files", "skills/*/SKILL.md"], {
    cwd: root,
    encoding: "utf8",
  })
    .stdout.split(/\r?\n/)
    .filter(Boolean);
  for (const rel of skillsList) {
    const txt = readFileSync(join(root, rel), "utf8");
    const m = txt.match(/^---\r?\n[\s\S]*?\r?\n---/);
    allSkillFmBytes += byteLen(m ? m[0] : txt.slice(0, 400));
    skillCount++;
  }
  const agentsBytes = readFilesBytes(["AGENTS.md"]).total;
  rows.push({
    check: "agent-audit",
    scriptBytes: byteLen(auditOut),
    rawBytes: allSkillFmBytes + agentsBytes,
    rawFiles: skillCount + 1,
  });

  // 3. brain-memory rebuild --check on a realistic 12-note fixture vs reading all notes
  const tmp = mkdtempSync(join(tmpdir(), "bench-roi-brain-"));
  try {
    const brainDir = join(tmp, "brain");
    mkdirSync(brainDir, { recursive: true });
    let rawBrainBytes = 0;
    const indexLines = ["# Brain Index", ""];
    for (let i = 1; i <= 12; i++) {
      const name = `note-${String(i).padStart(2, "0")}.md`;
      const body =
        `# Decision ${i}\n\nSummary of architectural decision ${i} with trade-offs, benchmarks, links, and follow-up verification notes.\n`.repeat(
          4,
        );
      writeFileSync(join(brainDir, name), body);
      rawBrainBytes += byteLen(body);
      indexLines.push(`- [${name}](./${name}) - Decision ${i}`);
    }
    writeFileSync(join(brainDir, "index.md"), `${indexLines.join("\n")}\n`);
    const brainCheckOut = runScriptText([
      join(root, "skills/brain-memory/scripts/rebuild-brain-index.mjs"),
      brainDir,
      "--check",
    ]);
    rows.push({
      check: "brain-index --check (12 notes)",
      scriptBytes: byteLen(brainCheckOut),
      rawBytes: rawBrainBytes,
      rawFiles: 12,
    });
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }

  const enriched = rows.map((r) => ({
    ...r,
    scriptEstTok: Math.round(r.scriptBytes / 4),
    rawEstTok: Math.round(r.rawBytes / 4),
    compressionRatio: r.scriptBytes > 0 ? Number((r.rawBytes / r.scriptBytes).toFixed(1)) : 0,
    estTokensSaved: Math.round((r.rawBytes - r.scriptBytes) / 4),
  }));

  if (opts.json) {
    console.log(
      JSON.stringify({ layer: 1, method: "deterministic-bytes-div-4", rows: enriched }, null, 2),
    );
    return;
  }

  console.log("=== Layer 1 ROI Benchmark (Script-vs-Raw, 0 LLM tokens) ===");
  console.log(
    `${"Check".padEnd(32)} ${"Script".padStart(10)} ${"Raw Files".padStart(12)} ${"Ratio".padStart(8)} ${"Est Saved".padStart(11)}`,
  );
  for (const r of enriched) {
    console.log(
      `${r.check.padEnd(32)} ${`${r.scriptEstTok} tok`.padStart(10)} ${`${r.rawEstTok} tok`.padStart(12)} ${`${r.compressionRatio}x`.padStart(8)} ${`~${r.estTokensSaved} tok`.padStart(11)}`,
    );
  }
  console.log("");
  console.log(
    "Note: Layer 1 measures single-invocation compression (est bytes/4). Run with --ab for real agy tokens on Gemini Helium.",
  );
}

function getPluginEnabled() {
  const out = execFileSync("agy", ["plugin", "list", "--json"], { encoding: "utf8" });
  const data = JSON.parse(out);
  const items = Array.isArray(data) ? data : data.plugins || [];
  const found = items.find((p) => p.name === "engineered-skills");
  if (!found) return null;
  return Boolean(found.enabled);
}

function setPluginEnabled(enabled) {
  execFileSync("agy", ["plugin", enabled ? "enable" : "disable", "engineered-skills"], {
    stdio: "pipe",
  });
}

function median(vals) {
  if (vals.length === 0) return 0;
  const s = [...vals].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 === 0 ? (s[mid - 1] + s[mid]) / 2 : s[mid];
}

function iqr(vals) {
  if (vals.length < 4) return 0;
  const s = [...vals].sort((a, b) => a - b);
  const q = (p) => {
    const idx = (s.length - 1) * p;
    const lo = Math.floor(idx);
    const hi = Math.ceil(idx);
    return s[lo] + (s[hi] - s[lo]) * (idx - lo);
  };
  return q(0.75) - q(0.25);
}

function runOneAgy(task, opts) {
  const res = spawnSync(
    "agy",
    [
      "-p",
      task.prompt,
      "--model",
      opts.model,
      "--output-format",
      "json",
      "--print-timeout",
      opts.timeout,
      "--dangerously-skip-permissions",
    ],
    {
      cwd: root,
      encoding: "utf8",
      timeout: 180000,
    },
  );

  let parsed = null;
  const stdout = (res.stdout || "").trim();
  const lastJsonLine = stdout
    .split(/\r?\n/)
    .reverse()
    .find((l) => l.trim().startsWith("{"));
  if (lastJsonLine) {
    try {
      parsed = JSON.parse(lastJsonLine);
    } catch {
      parsed = null;
    }
  }

  const usage = parsed?.usage || {};
  const inputTokens = Number(usage.input_tokens || 0);
  const cacheReadTokens = Number(usage.cache_read_tokens || 0);
  const outputTokens = Number(usage.output_tokens || 0);
  const thinkingTokens = Number(usage.thinking_tokens || 0);
  const response = String(parsed?.response || "");
  const re = new RegExp(task.expectOutputRegex, "i");
  const passed = parsed?.status === "SUCCESS" && re.test(response);
  const effectiveInput = inputTokens + opts.cacheDiscount * cacheReadTokens;

  return {
    status: parsed?.status || `EXIT_${res.status}`,
    conversationId: parsed?.conversation_id || null,
    durationSec: Number(parsed?.duration_seconds || 0),
    numTurns: Number(parsed?.num_turns || 0),
    inputTokens,
    cacheReadTokens,
    outputTokens,
    thinkingTokens,
    effectiveInput: Math.round(effectiveInput),
    passed,
  };
}

function runLayer2(opts) {
  const spec = JSON.parse(readFileSync(opts.tasksFile, "utf8"));
  const tasks = opts.task ? spec.tasks.filter((t) => t.id === opts.task) : spec.tasks;
  if (tasks.length === 0) {
    console.error(
      `No matching task found in ${opts.tasksFile}${opts.task ? ` for --task ${opts.task}` : ""}`,
    );
    process.exit(1);
  }

  const totalCalls = tasks.length * 2 * opts.runs;
  if (opts.dryRun) {
    console.log("=== Layer 2 A/B ROI Benchmark (DRY RUN) ===");
    console.log(`Model         : ${opts.model}`);
    console.log(`Runs per arm  : ${opts.runs} (2 arms: plugin OFF vs ON)`);
    console.log(`Total agy runs: ${totalCalls}`);
    console.log(`Cache discount: ${opts.cacheDiscount}`);
    console.log("Tasks:");
    for (const t of tasks) {
      console.log(`  - ${t.id}: ${t.description}`);
    }
    console.log("");
    console.log(
      "Note: --ab temporarily toggles `engineered-skills` plugin off/on and always restores original state in finally.",
    );
    return;
  }

  const originalState = getPluginEnabled();
  if (originalState === null) {
    console.error("Plugin 'engineered-skills' is not installed. Run `agy plugin install .` first.");
    process.exit(1);
  }

  const results = [];
  try {
    for (const task of tasks) {
      const armA = [];
      const armB = [];

      // Alternate order to avoid time-of-day/cache bias
      for (let r = 0; r < opts.runs; r++) {
        const order = r % 2 === 0 ? [false, true] : [true, false];
        for (const enabled of order) {
          setPluginEnabled(enabled);
          const out = runOneAgy(task, opts);
          (enabled ? armB : armA).push(out);
          if (!opts.json) {
            console.log(
              `[${task.id}] run ${r + 1}/${opts.runs} plugin=${enabled ? "ON " : "OFF"} ${out.passed ? "PASS" : "FAIL"} eff_in=${out.effectiveInput} uncached=${out.inputTokens} cache=${out.cacheReadTokens} out=${out.outputTokens} (${out.durationSec.toFixed(1)}s)`,
            );
          }
        }
      }

      const passA = armA.filter((x) => x.passed);
      const passB = armB.filter((x) => x.passed);
      const medA = median(passA.map((x) => x.effectiveInput));
      const medB = median(passB.map((x) => x.effectiveInput));
      const iqrA = iqr(passA.map((x) => x.effectiveInput));
      const iqrB = iqr(passB.map((x) => x.effectiveInput));
      const bothPassed = passA.length > 0 && passB.length > 0;
      const savings = bothPassed ? Math.round(medA - medB) : null;

      results.push({
        task: task.id,
        passRateA: `${passA.length}/${armA.length}`,
        passRateB: `${passB.length}/${armB.length}`,
        medianEffInA: Math.round(medA),
        medianEffInB: Math.round(medB),
        iqrA: Math.round(iqrA),
        iqrB: Math.round(iqrB),
        netSavingsEffIn: savings,
        armA,
        armB,
      });
    }
  } finally {
    setPluginEnabled(originalState);
  }

  if (opts.json) {
    console.log(
      JSON.stringify(
        {
          layer: 2,
          model: opts.model,
          runsPerArm: opts.runs,
          cacheDiscount: opts.cacheDiscount,
          restoredPluginEnabled: originalState,
          results,
        },
        null,
        2,
      ),
    );
    return;
  }

  console.log("");
  console.log(
    `=== Layer 2 Summary (model=${opts.model}, d=${opts.cacheDiscount}, runs=${opts.runs}) ===`,
  );
  for (const r of results) {
    const deltaStr =
      r.netSavingsEffIn === null
        ? "N/A (incomplete pass)"
        : r.netSavingsEffIn >= 0
          ? `saved ${r.netSavingsEffIn} eff_in`
          : `cost +${Math.abs(r.netSavingsEffIn)} eff_in`;
    console.log(
      `  ${r.task.padEnd(22)} A=${r.passRateA} (${r.medianEffInA}±${r.iqrA})  B=${r.passRateB} (${r.medianEffInB}±${r.iqrB})  -> ${deltaStr}`,
    );
  }
}

const opts = parseArgs(process.argv.slice(2));
if (opts.ab) runLayer2(opts);
else runLayer1(opts);
