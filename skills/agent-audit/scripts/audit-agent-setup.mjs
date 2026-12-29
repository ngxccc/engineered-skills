#!/usr/bin/env node

import { existsSync, readdirSync, readFileSync, realpathSync } from "node:fs";
import { basename, join, resolve } from "node:path";

const args = process.argv.slice(2);
const jsonMode = args.includes("--json");
const targetArg = args.find((a) => !a.startsWith("-"));
const root = resolve(targetArg || process.cwd());

const SKILL_CEILING_WARN = 60;
const SKILL_CEILING_FAIL = 100;
const SKILL_MAX_LINES = 200;
const INSTRUCTIONS_MAX_LINES = 120;

function readText(fullPath) {
  try {
    return readFileSync(fullPath, "utf8");
  } catch {
    return "";
  }
}

function parseFrontmatterField(raw, key) {
  const fm = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!fm) return "";
  const re = new RegExp(`^${key}:\\s*(.+)$`, "m");
  const m = fm[1].match(re);
  if (!m) return "";
  return m[1].trim().replace(/^["']|["']$/g, "");
}

function collectSkillsDirs() {
  const candidates = ["skills", ".claude/skills", ".agents/skills", ".omp/skills"];
  return candidates
    .map((rel) => ({ rel, full: join(root, rel) }))
    .filter((c) => existsSync(c.full));
}

function analyzeCron(expr) {
  const parts = expr.trim().split(/\s+/);
  if (parts.length < 5) return { tooFrequent: false, reason: "non-standard cron expression" };
  const [minute, hour] = parts;
  if (minute === "*" || /^\*\/([1-9]|[1-5]\d)$/.test(minute)) {
    const stepMatch = minute.match(/^\*\/(\d+)$/);
    const step = stepMatch ? Number(stepMatch[1]) : 1;
    if (
      step < 60 &&
      (hour === "*" || hour.includes(",") || hour.includes("/") || hour.includes("-"))
    ) {
      return { tooFrequent: true, reason: `runs every ${step} min (exceeds hourly ceiling)` };
    }
  }
  if (minute.includes(",") && hour === "*") {
    return { tooFrequent: true, reason: "runs multiple times per hour" };
  }
  return { tooFrequent: false, reason: "hourly or slower" };
}

function jaccardSimilarity(aWords, bWords) {
  if (aWords.size === 0 || bWords.size === 0) return 0;
  let shared = 0;
  for (const w of aWords) {
    if (bWords.has(w)) shared++;
  }
  return shared / (aWords.size + bWords.size - shared);
}

const STOPWORDS = new Set([
  "the",
  "and",
  "for",
  "with",
  "that",
  "this",
  "from",
  "when",
  "your",
  "into",
  "use",
  "using",
  "used",
  "run",
  "before",
  "after",
  "over",
  "each",
  "only",
  "not",
  "are",
  "you",
  "can",
  "its",
  "any",
  "all",
  "one",
]);

function tokenize(text) {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9-\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 4 && !STOPWORDS.has(w)),
  );
}

const skillDirs = collectSkillsDirs();
const seenRealPaths = new Set();
const skills = [];

for (const sd of skillDirs) {
  let entries = [];
  try {
    entries = readdirSync(sd.full, { withFileTypes: true });
  } catch {
    continue;
  }
  for (const entry of entries) {
    if (!entry.isDirectory() && !entry.isSymbolicLink()) continue;
    const skillPath = join(sd.full, entry.name, "SKILL.md");
    if (!existsSync(skillPath)) continue;
    let realKey = `${sd.rel}/${entry.name}`;
    try {
      realKey = realpathSync(skillPath);
    } catch {
      // fall back to logical path
    }
    if (seenRealPaths.has(realKey)) continue;
    seenRealPaths.add(realKey);

    const raw = readText(skillPath);
    const lines = raw.split(/\r?\n/).length;
    const description = parseFrontmatterField(raw, "description");
    const status = parseFrontmatterField(raw, "status") || "unknown";
    const userInvoked = parseFrontmatterField(raw, "disable-model-invocation") === "true";
    const hasScripts = existsSync(join(sd.full, entry.name, "scripts"));
    const hasProof = /^##\s+(Proof|Done when|It's working if|Verify)/im.test(raw);
    const hasNever = /^##\s+Never/im.test(raw) || /\bnever\b/i.test(raw);

    skills.push({
      id: entry.name,
      path: `${sd.rel}/${entry.name}/SKILL.md`,
      lines,
      status,
      userInvoked,
      description,
      tokens: tokenize(description),
      hasScripts,
      hasProof,
      hasNever,
    });
  }
}

const uniqueSkillNames = new Set(skills.map((s) => s.id));
const bloatedSkills = skills.filter((s) => s.lines > SKILL_MAX_LINES);

// Overlap detection across unique skills (first occurrence)
const firstByName = [];
const seenName = new Set();
for (const s of skills) {
  if (seenName.has(s.id)) continue;
  seenName.add(s.id);
  firstByName.push(s);
}
const missingProof = firstByName.filter((s) => !s.hasProof);
const missingNever = firstByName.filter((s) => !s.hasNever);
const overlaps = [];
for (let i = 0; i < firstByName.length; i++) {
  for (let j = i + 1; j < firstByName.length; j++) {
    const sim = jaccardSimilarity(firstByName[i].tokens, firstByName[j].tokens);
    if (sim >= 0.45) {
      overlaps.push({
        a: firstByName[i].id,
        b: firstByName[j].id,
        similarity: Number(sim.toFixed(2)),
      });
    }
  }
}

// Instructions file size check
const instructionFiles = ["AGENTS.md", "CLAUDE.md"]
  .filter((name) => existsSync(join(root, name)))
  .map((name) => ({
    file: name,
    lines: readText(join(root, name)).split(/\r?\n/).length,
  }));

// Cron schedule checks in GitHub workflows
const cronIssues = [];
const workflowDir = join(root, ".github", "workflows");
if (existsSync(workflowDir)) {
  for (const file of readdirSync(workflowDir).filter((f) => /\.ya?ml$/.test(f))) {
    const content = readText(join(workflowDir, file));
    const matches = content.matchAll(/cron:\s*["']([^"']+)["']/g);
    for (const m of matches) {
      const check = analyzeCron(m[1]);
      if (check.tooFrequent) {
        cronIssues.push({
          file: `.github/workflows/${file}`,
          cron: m[1],
          reason: check.reason,
        });
      }
    }
  }
}

const findings = [];
if (uniqueSkillNames.size >= SKILL_CEILING_FAIL) {
  findings.push({
    severity: "FAIL",
    rule: "skill-ceiling",
    detail: `${uniqueSkillNames.size} skills installed (exceeds ~100 practical ceiling; merge or retire)`,
  });
} else if (uniqueSkillNames.size >= SKILL_CEILING_WARN) {
  findings.push({
    severity: "WARN",
    rule: "skill-ceiling",
    detail: `${uniqueSkillNames.size} skills installed (approaching ~100 practical ceiling)`,
  });
}

for (const s of bloatedSkills) {
  findings.push({
    severity: "WARN",
    rule: "skill-bloat",
    detail: `${s.path} is ${s.lines} lines (>${SKILL_MAX_LINES}); move detail to references/ or scripts/`,
  });
}

for (const f of instructionFiles) {
  if (f.lines > INSTRUCTIONS_MAX_LINES) {
    findings.push({
      severity: "WARN",
      rule: "instruction-bloat",
      detail: `${f.file} is ${f.lines} lines (>${INSTRUCTIONS_MAX_LINES}); keep always-loaded files as pointers`,
    });
  }
}

for (const o of overlaps) {
  findings.push({
    severity: "WARN",
    rule: "skill-overlap",
    detail: `${o.a} and ${o.b} have overlapping descriptions (Jaccard ${o.similarity}); clarify trigger boundary or merge`,
  });
}

for (const c of cronIssues) {
  findings.push({
    severity: "FAIL",
    rule: "cron-too-frequent",
    detail: `${c.file} cron "${c.cron}" ${c.reason}; convert to event trigger or hourly max`,
  });
}

const failCount = findings.filter((f) => f.severity === "FAIL").length;
const warnCount = findings.filter((f) => f.severity === "WARN").length;

const report = {
  repo: basename(root),
  path: root,
  skillCount: uniqueSkillNames.size,
  withScripts: firstByName.filter((s) => s.hasScripts).length,
  instructionFiles,
  missingProofCount: missingProof.length,
  missingNeverCount: missingNever.length,
  overlaps,
  cronIssues,
  findings,
  summary: {
    fail: failCount,
    warn: warnCount,
    verdict: failCount > 0 ? "NEEDS_ATTENTION" : warnCount > 0 ? "OPTIMIZE" : "HEALTHY",
  },
};

if (jsonMode) {
  console.log(JSON.stringify(report, null, 2));
} else {
  console.log(`Agent Audit: ${report.repo}`);
  console.log(
    `Verdict: ${report.summary.verdict} | Skills: ${report.skillCount} (${report.withScripts} with scripts/) | FAIL: ${failCount} | WARN: ${warnCount}`,
  );
  if (instructionFiles.length > 0) {
    console.log(
      `Instructions: ${instructionFiles.map((i) => `${i.file} (${i.lines} lines)`).join(", ")}`,
    );
  }
  console.log(
    `Signals: ${firstByName.length - missingProof.length}/${firstByName.length} have proof/done-when section | ${firstByName.length - missingNever.length}/${firstByName.length} mention guardrails (never)`,
  );
  if (findings.length > 0) {
    console.log("\nFindings:");
    for (const f of findings) {
      console.log(`- [${f.severity}] ${f.rule}: ${f.detail}`);
    }
  } else {
    console.log("\nNo ceiling, bloat, overlap, or cron issues found.");
  }
  console.log(
    "\n4-Lever Optimization Order: 1. Cut  2. Event (<= hourly)  3. Fresh context  4. Script",
  );
}

if (failCount > 0) {
  process.exit(1);
}
