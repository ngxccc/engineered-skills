#!/usr/bin/env node

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const agyMode = process.argv.includes("--format") && process.argv.includes("agy");

function finish() {
  if (agyMode) {
    console.log("{}");
  }
  process.exit(0);
}

let input = "";
try {
  input = readFileSync(0, "utf8");
} catch {
  finish();
}

let payload = null;
try {
  payload = input.trim() ? JSON.parse(input) : null;
} catch {
  finish();
}

const filePath =
  payload?.toolCall?.args?.Path ||
  payload?.toolCall?.args?.TargetFile ||
  payload?.tool_input?.file_path ||
  payload?.tool_input?.path ||
  payload?.file_path ||
  "";

if (typeof filePath !== "string" || !/(^|[\\/])brain[\\/].+\.md$/.test(filePath)) {
  finish();
}

const match = filePath.match(/^(.*[\\/])brain[\\/].+\.md$/);
const brainDir = resolve(match ? join(match[1], "brain") : "brain");
if (!existsSync(brainDir)) {
  finish();
}

const hookDir = dirname(fileURLToPath(import.meta.url));
const rebuilder = resolve(
  hookDir,
  "..",
  "skills",
  "brain-memory",
  "scripts",
  "rebuild-brain-index.mjs",
);
if (!existsSync(rebuilder)) {
  finish();
}

try {
  execFileSync(process.execPath, [rebuilder, brainDir], { stdio: ["ignore", "pipe", "ignore"] });
} catch {
  // Never block edits on hook indexing errors
}

finish();
