#!/usr/bin/env node
// Local telemetry report for Antigravity (agy) transcript.jsonl files.
// Measures real prompt cache hit rates, cold mid-session misses, cold (unused)
// model-invoked skills, and false-trigger proxy signals without billing APIs.

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function parseArgs(argv) {
  const opts = {
    brainDir: join(homedir(), ".gemini", "antigravity-cli", "brain"),
    model: "",
    sinceDays: 0,
    json: false,
    includeRepoEdits: false,
    cacheDiscount: 0.1,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--brain-dir" && argv[i + 1]) opts.brainDir = argv[++i];
    else if (a === "--model" && argv[i + 1]) opts.model = argv[++i];
    else if (a === "--since-days" && argv[i + 1]) opts.sinceDays = Number(argv[++i]) || 0;
    else if (a === "--cache-discount" && argv[i + 1]) opts.cacheDiscount = Number(argv[++i]);
    else if (a === "--json") opts.json = true;
    else if (a === "--include-repo-edits") opts.includeRepoEdits = true;
    else if (a === "--help" || a === "-h") {
      console.log(
        [
          "Usage: node scripts/telemetry-report.mjs [options]",
          "",
          "Options:",
          "  --brain-dir <path>      Transcript root (default: ~/.gemini/antigravity-cli/brain)",
          "  --model <substring>     Filter model steps by exact or substring model name",
          "  --since-days <n>        Include conversations active in the last N days",
          "  --cache-discount <f>    Effective billing weight of cached reads (default: 0.1)",
          "  --include-repo-edits    Include conversations that edited engineered-skills/skills/*",
          "  --json                  Emit structured JSON output",
        ].join("\n"),
      );
      process.exit(0);
    }
  }
  return opts;
}

function parseFrontmatter(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) return {};
  const fm = {};
  let key = null;
  let buf = [];
  for (const line of m[1].split(/\r?\n/)) {
    const km = line.match(/^([a-zA-Z0-9_-]+):\s*(.*)$/);
    if (km && !line.startsWith(" ") && !line.startsWith("\t")) {
      if (key !== null) fm[key] = buf.join(" ").trim();
      key = km[1];
      const val = km[2].trim();
      buf = [">", ">-", "|", "|-"].includes(val) ? [] : [val.replace(/^['"]|['"]$/g, "")];
    } else if (key !== null) {
      buf.push(line.trim());
    }
  }
  if (key !== null) fm[key] = buf.join(" ").trim();
  return fm;
}

function loadModelInvokedSkills() {
  const skillsDir = join(root, "skills");
  if (!existsSync(skillsDir)) return [];
  const list = [];
  for (const entry of readdirSync(skillsDir, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name.startsWith(".")) continue;
    const skillPath = join(skillsDir, entry.name, "SKILL.md");
    if (!existsSync(skillPath)) continue;
    const text = readFileSync(skillPath, "utf8");
    const fm = parseFrontmatter(text);
    const dmi = String(fm["disable-model-invocation"] || "").toLowerCase() === "true";
    if (dmi) continue;
    const desc = fm.description || "";
    const name = fm.name || entry.name;
    const lineBytes = Buffer.byteLength(`- ${name} (${skillPath}): ${desc}`, "utf8");
    list.push({ name, lineBytes, estTokens: Math.round(lineBytes / 4) });
  }
  return list.sort((a, b) => b.lineBytes - a.lineBytes);
}

const CORRECTION_RE =
  /\b(undo|revert|wrong|stop doing|don't use|skip that|not what i asked)\b|sai rồi|không cần|không phải|đừng dùng|bỏ qua đi/i;
const SKILL_READ_RE = /skills\/([a-z0-9-]+)\/SKILL\.md/g;
const WRITE_TOOL_NAMES = new Set(["write_file", "edit_file", "mcp_mcp-gate_gate_apply_edits"]);

function parseConversation(filePath, opts) {
  const raw = readFileSync(filePath, "utf8");
  const lines = raw.split(/\r?\n/).filter(Boolean);
  if (lines.length === 0) return null;

  const entries = [];
  for (const ln of lines) {
    try {
      entries.push(JSON.parse(ln));
    } catch {
      // Ignore malformed lines
    }
  }
  if (entries.length === 0) return null;

  const cutoffMs = opts.sinceDays > 0 ? Date.now() - opts.sinceDays * 86400 * 1000 : 0;
  let lastTs = 0;
  let isRepoEditSession = false;

  for (const e of entries) {
    const ts = e.created_at ? Date.parse(e.created_at) : 0;
    if (ts > lastTs) lastTs = ts;
    for (const tc of e.tool_calls || []) {
      const name = String(tc.name || "");
      const argsStr = JSON.stringify(tc.args || tc);
      if (WRITE_TOOL_NAMES.has(name) && /engineered-skills\/skills\//.test(argsStr)) {
        isRepoEditSession = true;
      }
    }
  }
  if (cutoffMs && lastTs && lastTs < cutoffMs) return null;

  let steps = 0;
  let inputTokens = 0;
  let cacheReadTokens = 0;
  let outputTokens = 0;
  let coldStarts = 0;
  let midSessionMisses = 0;
  let sawCacheHit = false;
  const byModel = new Map();
  const skillReads = new Map();
  const abandonEvents = [];
  const correctionEvents = [];

  for (let i = 0; i < entries.length; i++) {
    const e = entries[i];
    const hasUsage = "input_tokens" in e || "cache_read_tokens" in e;
    if (hasUsage) {
      const model = String(e.model || "unknown");
      if (!opts.model || model.toLowerCase().includes(opts.model.toLowerCase())) {
        const inp = Number(e.input_tokens || 0);
        const cache = Number(e.cache_read_tokens || 0);
        const out = Number(e.output_tokens || 0);
        steps++;
        inputTokens += inp;
        cacheReadTokens += cache;
        outputTokens += out;
        if (cache === 0) {
          if (sawCacheHit) midSessionMisses++;
          else coldStarts++;
        } else {
          sawCacheHit = true;
        }
        const m = byModel.get(model) || { steps: 0, input: 0, cache: 0, output: 0, midMisses: 0 };
        m.steps++;
        m.input += inp;
        m.cache += cache;
        m.output += out;
        if (cache === 0 && sawCacheHit) m.midMisses++;
        byModel.set(model, m);
      }
    }

    const readSkillsHere = [];
    for (const tc of e.tool_calls || []) {
      const toolName = String(tc.name || "");
      if (toolName !== "read_file" && toolName !== "mcp_mcp-gate_gate_read_slices") continue;
      const argsStr = JSON.stringify(tc.args || tc);
      for (const m of argsStr.matchAll(SKILL_READ_RE)) {
        const sk = m[1];
        readSkillsHere.push(sk);
        skillReads.set(sk, (skillReads.get(sk) || 0) + 1);
      }
    }

    if (readSkillsHere.length > 0 && !isRepoEditSession) {
      const nextSlice = entries.slice(i + 1, i + 5);
      const nextTools = nextSlice.flatMap((x) => x.tool_calls || []).map((t) => JSON.stringify(t));
      const nextUserMsg = nextSlice.find((x) => x.source === "USER" || x.type === "USER_INPUT");
      for (const sk of readSkillsHere) {
        const followedBySkillTool = nextTools.some(
          (t) => t.includes(`skills/${sk}/`) || t.includes(sk),
        );
        if (nextTools.length > 0 && !followedBySkillTool) {
          abandonEvents.push({ skill: sk, step: e.step_index ?? i });
        }
      }
      if (nextUserMsg && CORRECTION_RE.test(String(nextUserMsg.content || ""))) {
        correctionEvents.push({ skills: readSkillsHere, step: e.step_index ?? i });
      }
    }
  }

  return {
    id: filePath.split("/").slice(-4, -3)[0] || filePath,
    isRepoEditSession,
    steps,
    inputTokens,
    cacheReadTokens,
    outputTokens,
    coldStarts,
    midSessionMisses,
    byModel,
    skillReads,
    abandonEvents,
    correctionEvents,
  };
}

function fmtInt(n) {
  return Math.round(n).toLocaleString("en-US");
}

function pct(part, total) {
  return total > 0 ? `${((part / total) * 100).toFixed(1)}%` : "0.0%";
}

const opts = parseArgs(process.argv.slice(2));
if (!existsSync(opts.brainDir)) {
  console.error(`Brain directory not found: ${opts.brainDir}`);
  process.exit(1);
}

const transcripts = [];
for (const entry of readdirSync(opts.brainDir, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  const tp = join(opts.brainDir, entry.name, ".system_generated", "logs", "transcript.jsonl");
  if (existsSync(tp)) transcripts.push(tp);
}

const conversations = [];
for (const tp of transcripts.sort()) {
  const c = parseConversation(tp, opts);
  if (c && c.steps > 0) conversations.push(c);
}

let totalSteps = 0;
let totalInput = 0;
let totalCache = 0;
let totalOutput = 0;
let totalMidMisses = 0;
const modelTotals = new Map();
const normalSkillReads = new Map();
const allSkillReads = new Map();
const redundantReloads = [];
const allAbandons = [];
const allCorrections = [];
let repoEditCount = 0;
let normalConvCount = 0;

for (const c of conversations) {
  totalSteps += c.steps;
  totalInput += c.inputTokens;
  totalCache += c.cacheReadTokens;
  totalOutput += c.outputTokens;
  totalMidMisses += c.midSessionMisses;

  for (const [m, d] of c.byModel) {
    const cur = modelTotals.get(m) || { steps: 0, input: 0, cache: 0, output: 0, midMisses: 0 };
    cur.steps += d.steps;
    cur.input += d.input;
    cur.cache += d.cache;
    cur.output += d.output;
    cur.midMisses += d.midMisses;
    modelTotals.set(m, cur);
  }

  for (const [sk, n] of c.skillReads) {
    allSkillReads.set(sk, (allSkillReads.get(sk) || 0) + n);
  }

  if (c.isRepoEditSession) {
    repoEditCount++;
    if (!opts.includeRepoEdits) continue;
  } else {
    normalConvCount++;
  }

  for (const [sk, n] of c.skillReads) {
    normalSkillReads.set(sk, (normalSkillReads.get(sk) || 0) + n);
    if (n >= 2) redundantReloads.push({ conv: c.id.slice(0, 8), skill: sk, count: n });
  }
  allAbandons.push(...c.abandonEvents.map((e) => ({ conv: c.id.slice(0, 8), ...e })));
  allCorrections.push(...c.correctionEvents.map((e) => ({ conv: c.id.slice(0, 8), ...e })));
}

const modelInvoked = loadModelInvokedSkills();
const coldSkills = modelInvoked.filter((s) => (normalSkillReads.get(s.name) || 0) === 0);
const hotSkills = modelInvoked
  .filter((s) => (normalSkillReads.get(s.name) || 0) > 0)
  .map((s) => ({ ...s, hits: normalSkillReads.get(s.name) || 0 }))
  .sort((a, b) => b.hits - a.hits);

const totalPrompt = totalInput + totalCache;
const effectiveInput = totalInput + opts.cacheDiscount * totalCache;

const report = {
  brainDir: opts.brainDir,
  filters: {
    model: opts.model || null,
    sinceDays: opts.sinceDays,
    includeRepoEdits: opts.includeRepoEdits,
    cacheDiscount: opts.cacheDiscount,
  },
  summary: {
    conversations: conversations.length,
    normalConversations: normalConvCount,
    repoEditConversationsExcluded: opts.includeRepoEdits ? 0 : repoEditCount,
    steps: totalSteps,
    inputTokens: totalInput,
    cacheReadTokens: totalCache,
    outputTokens: totalOutput,
    cacheHitRate: totalPrompt > 0 ? Number(((totalCache / totalPrompt) * 100).toFixed(2)) : 0,
    effectiveInputTokens: Math.round(effectiveInput),
    midSessionColdMisses: totalMidMisses,
  },
  byModel: [...modelTotals.entries()]
    .sort((a, b) => b[1].steps - a[1].steps)
    .map(([model, d]) => ({
      model,
      steps: d.steps,
      inputTokens: d.input,
      cacheReadTokens: d.cache,
      outputTokens: d.output,
      cacheHitRate:
        d.input + d.cache > 0 ? Number(((d.cache / (d.input + d.cache)) * 100).toFixed(2)) : 0,
      midSessionColdMisses: d.midMisses,
    })),
  skills: {
    modelInvokedCount: modelInvoked.length,
    hotSkills,
    coldSkills,
    coldStaticEstTokensPerTurn: coldSkills.reduce((acc, s) => acc + s.estTokens, 0),
    falseTriggerProxies: {
      readAndAbandonCount: allAbandons.length,
      redundantReloadCount: redundantReloads.length,
      userCorrectionAfterSkillCount: allCorrections.length,
      samples: {
        abandons: allAbandons.slice(0, 10),
        reloads: redundantReloads.slice(0, 10),
        corrections: allCorrections.slice(0, 10),
      },
    },
  },
};

if (opts.json) {
  console.log(JSON.stringify(report, null, 2));
  process.exit(0);
}

console.log("=== Local Transcript Telemetry ===");
console.log(
  `Conversations: ${conversations.length} (normal: ${normalConvCount}, repo-edit excluded: ${report.summary.repoEditConversationsExcluded})`,
);
console.log(`Model steps  : ${fmtInt(totalSteps)}`);
console.log(
  `Tokens       : uncached=${fmtInt(totalInput)} | cache_read=${fmtInt(totalCache)} | output=${fmtInt(totalOutput)}`,
);
console.log(
  `Cache hit    : ${pct(totalCache, totalPrompt)} | effective_input(d=${opts.cacheDiscount})=${fmtInt(effectiveInput)} | mid-session misses=${totalMidMisses}`,
);
console.log("");
console.log("--- By Model ---");
for (const m of report.byModel) {
  console.log(
    `  ${m.model.padEnd(28)} steps=${String(m.steps).padStart(4)}  hit=${pct(m.cacheReadTokens, m.inputTokens + m.cacheReadTokens).padStart(6)}  uncached=${fmtInt(m.inputTokens).padStart(10)}  midMiss=${m.midSessionColdMisses}`,
  );
}
console.log("");
console.log(
  `--- Skill Utilization (${hotSkills.length} active, ${coldSkills.length} cold of ${modelInvoked.length} model-invoked) ---`,
);
if (hotSkills.length > 0) {
  console.log("  Active:");
  for (const s of hotSkills.slice(0, 12)) {
    console.log(
      `    ${s.name.padEnd(32)} hits=${String(s.hits).padStart(3)}  ~${s.estTokens} tok/turn`,
    );
  }
} else {
  console.log("  Active: (none in normal sessions)");
}
console.log(
  `  Cold total always-on cost: ~${report.skills.coldStaticEstTokensPerTurn} est tok/turn (bytes/4) across ${coldSkills.length} unused skills`,
);
for (const s of coldSkills.slice(0, 10)) {
  console.log(
    `    [cold] ${s.name.padEnd(32)} ~${String(s.estTokens).padStart(3)} tok/turn (${s.lineBytes} B)`,
  );
}
if (coldSkills.length > 10) console.log(`    ... and ${coldSkills.length - 10} more`);
console.log("");
console.log("--- False Trigger Proxies (normal sessions) ---");
console.log(`  Read-and-abandon         : ${allAbandons.length}`);
console.log(`  Redundant SKILL.md reload: ${redundantReloads.length}`);
console.log(`  Correction after skill   : ${allCorrections.length}`);
console.log("");
console.log(
  "Note: cold/active counts depend on SKILL.md read tool calls; plugin sessions using preloaded skills only appear when read_file touches SKILL.md.",
);
