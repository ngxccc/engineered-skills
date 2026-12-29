#!/usr/bin/env node

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const DEFAULT_PATHS = [".github", "docs/standards", "AGENTS.md", "CLAUDE.md", "GLOSSARY.md"];

const SKIP_DIRS = new Set([
  ".git",
  "node_modules",
  "vendor",
  "dist",
  "bin",
  "target",
  ".next",
  ".worktrees",
  ".turbo",
  ".cache",
  "build",
  "coverage",
]);

const RE_COMPOUND = /(?:^|\s)(?:&|and)(?:\s|$)/i;
const RE_INLINE_CODE = /`[^`]*`/g;
const RE_YAML_KEY_VAL = /^\s*(?:-\s*)?(label|name):\s*(.+?)\s*$/;
const RE_MD_HEADING = /^\s*#{1,6}\s+(.+?)\s*$/;
const RE_BOLD_LABEL = /^\s*-\s+\*\*([^*]+)\*\*/;
const RE_PROMPT_KEY = /^\s*-\s+([^:]+):/;

const YAML_STRUCTURAL_KEYS = new Set(["label", "name", "type", "id", "uses", "run", "with", "env"]);

export function hasCompoundJoiner(text) {
  const cleaned = text
    .replace(RE_INLINE_CODE, "")
    .trim()
    .replace(/^["']|["']$/g, "");
  return RE_COMPOUND.test(cleaned);
}

export function checkContent(relPath, content) {
  const ext = extname(relPath).toLowerCase();
  const isYAML = ext === ".yml" || ext === ".yaml";
  const isMD = ext === ".md";
  if (!isYAML && !isMD) return [];

  const violations = [];
  const lines = content.split(/\r?\n/);
  let inFence = false;

  for (let idx = 0; idx < lines.length; idx++) {
    const lineNum = idx + 1;
    const line = lines[idx];
    const trimmed = line.trim();

    if (trimmed.startsWith("```")) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;

    if (isYAML) {
      const kv = RE_YAML_KEY_VAL.exec(line);
      if (kv) {
        if (hasCompoundJoiner(kv[2])) {
          violations.push({
            file: relPath,
            line: lineNum,
            kind: `yaml ${kv[1]}`,
            text: kv[2].trim(),
          });
        }
        continue;
      }

      const heading = RE_MD_HEADING.exec(line);
      if (heading) {
        if (hasCompoundJoiner(heading[1])) {
          violations.push({
            file: relPath,
            line: lineNum,
            kind: "template heading",
            text: heading[1].trim(),
          });
        }
        continue;
      }

      const promptKey = RE_PROMPT_KEY.exec(line);
      if (promptKey) {
        const key = promptKey[1].trim();
        const firstToken = key.split(/\s+/)[0]?.toLowerCase() ?? "";
        if (!YAML_STRUCTURAL_KEYS.has(firstToken) && hasCompoundJoiner(key)) {
          violations.push({
            file: relPath,
            line: lineNum,
            kind: "template field",
            text: key,
          });
        }
      }
      continue;
    }

    const heading = RE_MD_HEADING.exec(line);
    if (heading) {
      if (hasCompoundJoiner(heading[1])) {
        violations.push({
          file: relPath,
          line: lineNum,
          kind: "markdown heading",
          text: heading[1].trim(),
        });
      }
      continue;
    }

    const boldLabel = RE_BOLD_LABEL.exec(line);
    if (boldLabel && hasCompoundJoiner(boldLabel[1])) {
      violations.push({
        file: relPath,
        line: lineNum,
        kind: "markdown label",
        text: boldLabel[1].trim(),
      });
    }
  }

  return violations;
}

function walkFiles(target, out) {
  if (!existsSync(target)) return;
  const stat = statSync(target);
  if (!stat.isDirectory()) {
    out.push(target);
    return;
  }
  for (const entry of readdirSync(target, { withFileTypes: true })) {
    const full = join(target, entry.name);
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      walkFiles(full, out);
      continue;
    }
    const ext = extname(entry.name).toLowerCase();
    if (ext === ".yml" || ext === ".yaml" || ext === ".md") {
      out.push(full);
    }
  }
}

export function lintRoot(rootDir = ".", rawPaths = DEFAULT_PATHS) {
  const root = resolve(rootDir);
  const paths =
    typeof rawPaths === "string"
      ? rawPaths
          .split(",")
          .map((p) => p.trim())
          .filter(Boolean)
      : rawPaths;

  const files = [];
  for (const rel of paths) {
    walkFiles(join(root, rel), files);
  }
  files.sort();

  const violations = [];
  for (const file of files) {
    const relPath = relative(root, file).replace(/\\/g, "/");
    const content = readFileSync(file, "utf8");
    violations.push(...checkContent(relPath, content));
  }
  return violations;
}

function main() {
  const rootDir = process.env.DOCSLINT_ROOT || process.argv[2] || ".";
  const rawPaths = process.env.DOCSLINT_PATHS || process.argv[3] || DEFAULT_PATHS;
  const violations = lintRoot(rootDir, rawPaths);

  if (violations.length > 0) {
    const isGHA = process.env.GITHUB_ACTIONS === "true";
    for (const v of violations) {
      const msg = `compound ${v.kind} uses 'and'/'&' (${v.text}) — split into separate items or use a single term`;
      if (isGHA) {
        console.error(`::error file=${v.file},line=${v.line}::${msg}`);
      } else {
        console.error(`${v.file}:${v.line}: ${msg}`);
      }
    }
    process.exit(1);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main();
}
