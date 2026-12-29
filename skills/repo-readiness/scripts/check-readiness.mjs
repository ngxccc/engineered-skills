#!/usr/bin/env node

import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { basename, join, relative, resolve } from "node:path";

const args = process.argv.slice(2);
const jsonMode = args.includes("--json");
const strictMode = args.includes("--strict");
const targetArg = args.find((a) => !a.startsWith("-"));
const root = resolve(targetArg || process.cwd());

const IGNORED_DIRS = new Set([
  ".git",
  "node_modules",
  "dist",
  "build",
  "out",
  ".next",
  ".nuxt",
  "target",
  "vendor",
  "__pycache__",
  ".venv",
  "venv",
  "coverage",
  ".turbo",
  ".cache",
]);

function readText(relPath) {
  const full = join(root, relPath);
  if (!existsSync(full)) return "";
  try {
    return readFileSync(full, "utf8");
  } catch {
    return "";
  }
}

function readJson(relPath) {
  const raw = readText(relPath);
  if (!raw) return null;
  try {
    const cleaned = raw
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/^\s*\/\/.*$/gm, "")
      .replace(/,\s*([}\]])/g, "$1");
    return JSON.parse(cleaned);
  } catch {
    return null;
  }
}

function hasAny(paths) {
  return paths.find((p) => existsSync(join(root, p))) || null;
}

function walkFiles(dir, maxFiles = 2000, maxDepth = 5) {
  const out = [];
  const stack = [{ dir, depth: 0 }];
  while (stack.length > 0 && out.length < maxFiles) {
    const current = stack.pop();
    let entries;
    try {
      entries = readdirSync(current.dir, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const entry of entries) {
      if (out.length >= maxFiles) break;
      if (IGNORED_DIRS.has(entry.name)) continue;
      const full = join(current.dir, entry.name);
      if (entry.isDirectory()) {
        if (current.depth < maxDepth) {
          stack.push({ dir: full, depth: current.depth + 1 });
        }
      } else {
        out.push(relative(root, full).replace(/\\/g, "/"));
      }
    }
  }
  return out;
}

function getAllDeps(pkg) {
  if (!pkg || typeof pkg !== "object") return new Set();
  return new Set([
    ...Object.keys(pkg.dependencies || {}),
    ...Object.keys(pkg.devDependencies || {}),
    ...Object.keys(pkg.peerDependencies || {}),
  ]);
}

function findVerifySkills() {
  const roots = [".claude/skills", ".agents/skills", ".omp/skills", "skills"];
  const found = [];
  for (const r of roots) {
    const full = join(root, r);
    if (!existsSync(full)) continue;
    let entries = [];
    try {
      entries = readdirSync(full, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const entry of entries) {
      if (!entry.isDirectory() && !entry.isSymbolicLink()) continue;
      if (!entry.name.startsWith("verify-")) continue;
      const skillFile = join(full, entry.name, "SKILL.md");
      if (existsSync(skillFile)) {
        const hasFeatures = existsSync(join(full, entry.name, "features"));
        found.push({ path: `${r}/${entry.name}`, hasFeatures });
      }
    }
  }
  return found;
}

function detectGitTrackedEnv() {
  if (!existsSync(join(root, ".git"))) return [];
  try {
    const out = execFileSync("git", ["-C", root, "ls-files"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    });
    return out
      .split(/\r?\n/)
      .filter((f) => /(^|\/)\.env($|\.(?!example|sample|template|dist))/.test(f));
  } catch {
    return [];
  }
}

const files = walkFiles(root);
const pkg = readJson("package.json");
const pkgDeps = getAllDeps(pkg);
const pkgScripts = pkg?.scripts && typeof pkg.scripts === "object" ? pkg.scripts : {};
const allScriptValues = Object.values(pkgScripts).join("\n");

const stacks = [];
const hasJs = Boolean(pkg);
const hasTs =
  Boolean(hasAny(["tsconfig.json", "tsconfig.base.json"])) ||
  pkgDeps.has("typescript") ||
  files.some((f) => /\.tsx?$/.test(f));
const hasGo = Boolean(hasAny(["go.mod"]));
const hasPy = Boolean(hasAny(["pyproject.toml", "requirements.txt", "setup.py", "Pipfile"]));
const hasRust = Boolean(hasAny(["Cargo.toml"]));

if (hasTs) stacks.push("typescript");
else if (hasJs) stacks.push("javascript");
if (hasGo) stacks.push("go");
if (hasPy) stacks.push("python");
if (hasRust) stacks.push("rust");
if (stacks.length === 0) stacks.push("unknown");

const checks = [];
function addCheck(pillar, id, status, evidence, detail, fixSkill) {
  checks.push({ pillar, id, status, evidence, detail, fixSkill });
}

// 1. Type Strictness
if (hasTs) {
  const tsFile = hasAny(["tsconfig.json", "tsconfig.base.json"]);
  const tsconfig = tsFile ? readJson(tsFile) : null;
  const opts = tsconfig?.compilerOptions || {};
  const strict = opts.strict === true;
  const extraStrict =
    opts.noUncheckedIndexedAccess === true || opts.exactOptionalPropertyTypes === true;
  if (strict && extraStrict) {
    addCheck(
      "types",
      "ts-strict",
      "PASS",
      tsFile,
      "strict: true with extra index/optional safety enabled",
      "typescript-best-practices",
    );
  } else if (strict) {
    addCheck(
      "types",
      "ts-strict",
      "WARN",
      tsFile,
      "strict: true enabled; consider noUncheckedIndexedAccess and exactOptionalPropertyTypes",
      "typescript-best-practices",
    );
  } else {
    addCheck(
      "types",
      "ts-strict",
      "FAIL",
      tsFile || "missing tsconfig.json",
      "TypeScript strict mode is not enabled",
      "typescript-best-practices",
    );
  }
} else if (hasPy) {
  const pyproject = readText("pyproject.toml");
  const hasMypy =
    Boolean(hasAny(["mypy.ini", ".mypy.ini", "pyrightconfig.json"])) ||
    /\[tool\.(mypy|pyright)\]/m.test(pyproject);
  const strictPy = /strict\s*=\s*true|typeCheckingMode\s*=\s*"strict"/i.test(
    pyproject + readText("mypy.ini") + readText("pyrightconfig.json"),
  );
  if (hasMypy && strictPy) {
    addCheck(
      "types",
      "py-strict",
      "PASS",
      "mypy/pyright",
      "Strict type checking configured",
      "setup-repo",
    );
  } else if (hasMypy) {
    addCheck(
      "types",
      "py-strict",
      "WARN",
      "mypy/pyright",
      "Type checker configured without strict mode",
      "setup-repo",
    );
  } else {
    addCheck(
      "types",
      "py-strict",
      "FAIL",
      "none",
      "No Python type checker (mypy or pyright) detected",
      "setup-repo",
    );
  }
} else if (hasGo) {
  const hasGoTest = files.some((f) => f.endsWith("_test.go"));
  addCheck(
    "types",
    "go-vet",
    "PASS",
    "go.mod",
    hasGoTest
      ? "Go static typing active; verify `go vet ./...` runs in CI"
      : "Go static typing active; no *_test.go files yet",
    "setup-repo",
  );
} else if (hasRust) {
  addCheck(
    "types",
    "rust-types",
    "PASS",
    "Cargo.toml",
    "Rust strict compiler typing active",
    "setup-repo",
  );
} else {
  addCheck("types", "type-check", "NA", "n/a", "No typed stack detected", "setup-repo");
}

// 2. Lint, Format & Boundaries
const lintConfigs = [
  "oxlintrc.json",
  ".oxlintrc.json",
  "eslint.config.js",
  "eslint.config.mjs",
  "eslint.config.ts",
  ".eslintrc",
  ".eslintrc.js",
  ".eslintrc.json",
  ".eslintrc.cjs",
  "biome.json",
  "biome.jsonc",
  ".golangci.yml",
  ".golangci.yaml",
  "ruff.toml",
  ".ruff.toml",
  ".flake8",
  "clippy.toml",
  ".clippy.toml",
];
const foundLintConfig = hasAny(lintConfigs);
const hasLintScript =
  Object.keys(pkgScripts).some((k) => /^lint(:|$)/.test(k)) ||
  pkgDeps.has("oxlint") ||
  pkgDeps.has("eslint") ||
  pkgDeps.has("@biomejs/biome") ||
  /\[tool\.ruff\]/m.test(readText("pyproject.toml"));

if (foundLintConfig || hasLintScript) {
  addCheck(
    "lint",
    "linter-present",
    foundLintConfig ? "PASS" : "WARN",
    foundLintConfig || "package.json/pyproject.toml",
    foundLintConfig
      ? `Linter config present (${foundLintConfig})`
      : "Linter dependency or script found without explicit config file",
    "/setup-repo",
  );
} else {
  addCheck(
    "lint",
    "linter-present",
    "FAIL",
    "none",
    "No linter config or lint script detected",
    "/setup-repo",
  );
}

const formatConfigs = [
  ".oxfmtrc.json",
  "oxfmt.config.ts",
  ".prettierrc",
  ".prettierrc.json",
  ".prettierrc.js",
  "prettier.config.js",
  "prettier.config.mjs",
  "biome.json",
  "biome.jsonc",
  "rustfmt.toml",
  ".rustfmt.toml",
];
const foundFmt =
  hasAny(formatConfigs) ||
  Object.keys(pkgScripts).some((k) => /^(fmt|format)(:|$)/.test(k)) ||
  pkgDeps.has("oxfmt") ||
  pkgDeps.has("prettier");

addCheck(
  "lint",
  "formatter-present",
  foundFmt ? "PASS" : "WARN",
  typeof foundFmt === "string" ? foundFmt : foundFmt ? "package.json" : "none",
  foundFmt ? "Formatter configured" : "No formatter config or fmt script detected",
  "/setup-repo",
);

const boundaryConfigs = [
  ".dependency-cruiser.js",
  ".dependency-cruiser.cjs",
  ".dependency-cruiser.json",
  ".importlinter",
  "importlinter.ini",
];
const foundBoundaryCfg = hasAny(boundaryConfigs);
const lintCfgText = foundLintConfig ? readText(foundLintConfig) : "";
const hasBoundaryInLint =
  /boundaries|no-restricted-imports|no-restricted-syntax|import\/no-cycle|import-x\/no-cycle/.test(
    lintCfgText,
  );
const hasGoInternal = hasGo && files.some((f) => f.startsWith("internal/"));
const hasBoundaryDep =
  pkgDeps.has("dependency-cruiser") ||
  pkgDeps.has("eslint-plugin-boundaries") ||
  pkgDeps.has("eslint-plugin-import-x") ||
  pkgDeps.has("eslint-plugin-import");

if (foundBoundaryCfg || hasBoundaryInLint || hasGoInternal || hasBoundaryDep) {
  addCheck(
    "lint",
    "module-boundaries",
    "PASS",
    foundBoundaryCfg || (hasGoInternal ? "internal/" : foundLintConfig || "package.json"),
    "Module boundary or import restriction mechanism detected",
    "/setup-ts-deep-modules",
  );
} else if (hasTs) {
  addCheck(
    "lint",
    "module-boundaries",
    "FAIL",
    "none",
    "No deep-module boundary or restricted-import rule detected",
    "/setup-ts-deep-modules",
  );
} else {
  addCheck(
    "lint",
    "module-boundaries",
    "WARN",
    "none",
    "No explicit layer-boundary enforcement detected",
    "/setup-repo",
  );
}

// 3. Automated Tests (Unit / Integration)
const testFiles = files.filter((f) =>
  /(\.(test|spec)\.[cm]?[jt]sx?|_test\.go|(^|\/)test_[^/]+\.py|_test\.py|(^|\/)tests?\/.+\.(ts|js|py|go|rs))$/.test(
    f,
  ),
);
const testScript = pkgScripts.test || "";
const isPlaceholderTestScript = /no test specified/i.test(testScript);
const hasWatchDefault =
  /\b(vitest|jest)\b/.test(testScript) &&
  !/\b(run|--run|--watchAll=false|--ci|CI=true)\b/.test(testScript) &&
  !testScript.includes("test:ci");
const hasTestRunner =
  (Boolean(testScript) && !isPlaceholderTestScript) ||
  pkgDeps.has("vitest") ||
  pkgDeps.has("jest") ||
  pkgDeps.has("mocha") ||
  pkgDeps.has("ava") ||
  hasAny([
    "vitest.config.ts",
    "vitest.config.js",
    "jest.config.js",
    "jest.config.ts",
    "pytest.ini",
  ]) ||
  (hasGo && testFiles.some((f) => f.endsWith("_test.go"))) ||
  (hasRust && testFiles.length > 0);

if (hasTestRunner && testFiles.length > 0 && !hasWatchDefault) {
  addCheck(
    "tests",
    "automated-tests",
    "PASS",
    `${testFiles.length} test file(s)`,
    "Automated test runner configured with test files present",
    "tdd",
  );
} else if (hasTestRunner && hasWatchDefault) {
  addCheck(
    "tests",
    "automated-tests",
    "WARN",
    `package.json test script: "${testScript}"`,
    "Test script may block in watch mode; add `run` or `--watchAll=false` for CI",
    "tdd",
  );
} else if (hasTestRunner || testFiles.length > 0) {
  addCheck(
    "tests",
    "automated-tests",
    "WARN",
    testFiles.length > 0 ? `${testFiles.length} test file(s)` : "runner only",
    testFiles.length === 0
      ? "Test runner configured but zero test files found"
      : "Test files exist but no non-interactive test script found",
    "tdd",
  );
} else {
  addCheck(
    "tests",
    "automated-tests",
    "FAIL",
    "none",
    "No automated test runner or test files detected",
    "tdd",
  );
}

// 4. E2E & User-POV Verification
const e2eConfig = hasAny([
  "playwright.config.ts",
  "playwright.config.js",
  "playwright.config.mjs",
  "cypress.config.ts",
  "cypress.config.js",
  "cypress.config.mjs",
  "wdio.conf.ts",
  "wdio.conf.js",
]);
const hasE2eDir = hasAny(["e2e", "tests/e2e", "cypress", "playwright"]);
const hasE2eDep =
  pkgDeps.has("@playwright/test") ||
  pkgDeps.has("playwright") ||
  pkgDeps.has("cypress") ||
  pkgDeps.has("puppeteer");
const verifySkills = findVerifySkills();

if (e2eConfig || hasE2eDir || hasE2eDep) {
  addCheck(
    "e2e",
    "e2e-harness",
    "PASS",
    e2eConfig || hasE2eDir || "package.json",
    "E2E test harness detected",
    "/qa-audit",
  );
} else {
  addCheck(
    "e2e",
    "e2e-harness",
    "WARN",
    "none",
    "No E2E harness (Playwright/Cypress/e2e dir) detected",
    "/create-verification-skill",
  );
}

if (verifySkills.length > 0) {
  const withFeatures = verifySkills.filter((v) => v.hasFeatures);
  addCheck(
    "e2e",
    "verify-app-skill",
    withFeatures.length > 0 ? "PASS" : "WARN",
    verifySkills.map((v) => v.path).join(", "),
    withFeatures.length > 0
      ? "Project verify-<app> skill and features/ map present"
      : "verify-<app> skill found without features/ map",
    "/maintain-verification-skill",
  );
} else {
  addCheck(
    "e2e",
    "verify-app-skill",
    "FAIL",
    "none",
    "No project-local verify-<app> skill found for end-to-end agent proof",
    "/create-verification-skill",
  );
}

// 5. CI/CD Gate
const workflowDir = join(root, ".github", "workflows");
const workflowFiles = existsSync(workflowDir)
  ? readdirSync(workflowDir)
      .filter((f) => /\.ya?ml$/.test(f))
      .map((f) => `.github/workflows/${f}`)
  : [];
const altCi = hasAny([
  ".gitlab-ci.yml",
  ".circleci/config.yml",
  "Jenkinsfile",
  "azure-pipelines.yml",
]);
const ciFiles = workflowFiles.length > 0 ? workflowFiles : altCi ? [altCi] : [];

if (ciFiles.length === 0) {
  addCheck("ci", "ci-present", "FAIL", "none", "No CI/CD workflow file detected", "/setup-repo");
} else {
  const ciText = ciFiles.map((f) => readText(f)).join("\n");
  const runsLint = /\b(lint|oxlint|eslint|biome|ruff|golangci-lint|clippy|check-skills)\b/i.test(
    ciText,
  );
  const runsType = /\b(tsc|typecheck|type-check|mypy|pyright|go vet|cargo check)\b/i.test(ciText);
  const runsTest =
    /\b(npm test|pnpm test|yarn test|bun test|vitest|jest|pytest|go test|cargo test|playwright|cypress)\b/i.test(
      ciText,
    );
  const missing = [];
  if (!runsLint) missing.push("lint");
  if (!runsType && (hasTs || hasPy || hasGo || hasRust)) missing.push("typecheck");
  if (!runsTest) missing.push("test");

  if (missing.length === 0) {
    addCheck(
      "ci",
      "ci-gates",
      "PASS",
      ciFiles.join(", "),
      "CI runs lint, typecheck, and automated tests",
      "/setup-repo",
    );
  } else {
    addCheck(
      "ci",
      "ci-gates",
      "WARN",
      ciFiles.join(", "),
      `CI exists but appears missing: ${missing.join(", ")}`,
      "/setup-repo",
    );
  }
}

// 6. Pre-commit / Local Hooks
const hookPath = hasAny([
  ".husky",
  ".pre-commit-config.yaml",
  "lefthook.yml",
  "lefthook.yaml",
  ".lefthook.yml",
  ".lintstagedrc",
  ".lintstagedrc.json",
  ".lintstagedrc.js",
]);
const hasHookDep =
  pkgDeps.has("husky") ||
  pkgDeps.has("lefthook") ||
  pkgDeps.has("lint-staged") ||
  pkgDeps.has("simple-git-hooks") ||
  Boolean(pkg?.["lint-staged"]) ||
  /husky|lefthook|simple-git-hooks/.test(allScriptValues);

addCheck(
  "hooks",
  "pre-commit-hook",
  hookPath || hasHookDep ? "PASS" : "WARN",
  hookPath || (hasHookDep ? "package.json" : "none"),
  hookPath || hasHookDep
    ? "Local pre-commit hook or lint-staged config detected"
    : "No pre-commit hook (husky/lefthook/pre-commit) detected",
  "/setup-repo",
);

// 7. Agent Environment & Standards
const instructionFile = hasAny(["AGENTS.md", "CLAUDE.md"]);
if (!instructionFile) {
  addCheck(
    "agent",
    "instruction-file",
    "FAIL",
    "none",
    "Missing AGENTS.md or CLAUDE.md at repo root",
    "/setup-repo",
  );
} else {
  const lines = readText(instructionFile).split(/\r?\n/).length;
  addCheck(
    "agent",
    "instruction-file",
    lines <= 120 ? "PASS" : "WARN",
    `${instructionFile} (${lines} lines)`,
    lines <= 120
      ? "Instruction file is concise and pointer-friendly"
      : "Instruction file exceeds 120 lines; move details into docs/standards/ pointers",
    "writing-for-agents",
  );
}

const standardsDir = join(root, "docs", "standards");
const standardsCount = existsSync(standardsDir)
  ? readdirSync(standardsDir).filter(
      (f) => f.endsWith(".md") && statSync(join(standardsDir, f)).size > 0,
    ).length
  : 0;
const hasGlossary = Boolean(hasAny(["GLOSSARY.md", "GLOSSARY-MAP.md"]));

if (standardsCount >= 5 && hasGlossary) {
  addCheck(
    "agent",
    "standards-and-glossary",
    "PASS",
    `${standardsCount} std docs + glossary`,
    "Engineering standards and domain glossary present",
    "/setup-repo",
  );
} else if (standardsCount > 0 || hasGlossary) {
  addCheck(
    "agent",
    "standards-and-glossary",
    "WARN",
    `${standardsCount} std doc(s), glossary=${hasGlossary}`,
    "Partial docs/standards/ or missing GLOSSARY.md",
    "/setup-repo",
  );
} else {
  addCheck(
    "agent",
    "standards-and-glossary",
    "FAIL",
    "none",
    "Missing docs/standards/ and GLOSSARY.md",
    "/setup-repo",
  );
}

// 8. Security & Reproducibility
const lockfile = hasAny([
  "package-lock.json",
  "pnpm-lock.yaml",
  "yarn.lock",
  "bun.lock",
  "bun.lockb",
  "go.sum",
  "uv.lock",
  "poetry.lock",
  "Pipfile.lock",
  "Cargo.lock",
]);
addCheck(
  "security",
  "lockfile",
  lockfile ? "PASS" : "FAIL",
  lockfile || "none",
  lockfile ? "Dependency lockfile committed" : "No lockfile detected for reproducible installs",
  "security-audit",
);

const gitignore = readText(".gitignore");
const trackedEnv = detectGitTrackedEnv();
if (trackedEnv.length > 0) {
  addCheck(
    "security",
    "env-hygiene",
    "FAIL",
    trackedEnv.join(", "),
    "Tracked .env secret file(s) found in git index",
    "security-audit",
  );
} else if (gitignore && /^\.env(\*|$|\s)/m.test(gitignore)) {
  addCheck(
    "security",
    "env-hygiene",
    "PASS",
    ".gitignore",
    ".env files ignored and none tracked in git",
    "security-audit",
  );
} else {
  addCheck(
    "security",
    "env-hygiene",
    "WARN",
    gitignore ? ".gitignore" : "missing .gitignore",
    "Consider ignoring .env* patterns in .gitignore",
    "security-audit",
  );
}

const summary = {
  pass: checks.filter((c) => c.status === "PASS").length,
  warn: checks.filter((c) => c.status === "WARN").length,
  fail: checks.filter((c) => c.status === "FAIL").length,
  na: checks.filter((c) => c.status === "NA").length,
};
const scoredTotal = summary.pass + summary.warn + summary.fail;
const score =
  scoredTotal > 0 ? Math.round(((summary.pass + summary.warn * 0.5) / scoredTotal) * 100) : 0;

const verdict =
  summary.fail === 0 && summary.warn === 0
    ? "READY"
    : summary.fail === 0
      ? "READY_WITH_WARNINGS"
      : "NOT_READY";

const nextSkills = [
  ...new Set(checks.filter((c) => c.status !== "PASS" && c.status !== "NA").map((c) => c.fixSkill)),
];

const result = {
  repo: basename(root),
  path: root,
  stacks,
  score,
  verdict,
  summary,
  nextSkills,
  checks,
};

if (jsonMode) {
  console.log(JSON.stringify(result, null, 2));
} else {
  console.log(`Repo Readiness: ${result.repo} (${stacks.join(", ")})`);
  console.log(
    `Score: ${score}/100 | Verdict: ${verdict} | PASS ${summary.pass} | WARN ${summary.warn} | FAIL ${summary.fail}`,
  );
  console.log("");
  console.log("| Status | Pillar | Check | Evidence | Fix Skill |");
  console.log("| :--- | :--- | :--- | :--- | :--- |");
  for (const c of checks) {
    console.log(
      `| ${c.status} | ${c.pillar} | ${c.id} | ${c.evidence} | ${c.status === "PASS" || c.status === "NA" ? "-" : c.fixSkill} |`,
    );
  }
  const gaps = checks.filter((c) => c.status === "FAIL" || c.status === "WARN");
  if (gaps.length > 0) {
    console.log("\nGaps:");
    for (const g of gaps) {
      console.log(`- [${g.status}] ${g.id}: ${g.detail} -> ${g.fixSkill}`);
    }
  }
  if (nextSkills.length > 0) {
    console.log(`\nRecommended next skills: ${nextSkills.join(", ")}`);
  }
}

if (summary.fail > 0 || (strictMode && summary.warn > 0)) {
  process.exit(1);
}
