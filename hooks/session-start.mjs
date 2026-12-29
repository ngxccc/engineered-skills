#!/usr/bin/env node

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const agyMode = process.argv.includes("--format") && process.argv.includes("agy");

let cwd = process.cwd();
if (agyMode) {
  try {
    const raw = readFileSync(0, "utf8");
    const payload = raw.trim() ? JSON.parse(raw) : null;
    if (typeof payload?.cwd === "string" && payload.cwd.length > 0) {
      cwd = payload.cwd;
    } else if (
      Array.isArray(payload?.workspacePaths) &&
      typeof payload.workspacePaths[0] === "string"
    ) {
      cwd = payload.workspacePaths[0];
    }
  } catch {
    // Fall back to process.cwd()
  }
}

const hasBrainIndex = existsSync(join(cwd, "brain", "index.md"));

if (agyMode) {
  if (hasBrainIndex) {
    console.log(
      JSON.stringify({
        injectSteps: [
          {
            systemMessage: {
              systemMessage:
                "- Memory vault detected: read `brain/index.md` first (`brain-memory`).",
            },
          },
        ],
      }),
    );
  } else {
    console.log("{}");
  }
} else {
  const lines = [
    "# Engineered Skills Router Active",
    "- Non-trivial task: consult `skill-router` to pick the smallest fitting skill and run scripts before reading whole repos.",
    "- Repo setup check -> `repo-readiness` | Understand/why -> `how` | Sharpen prompt -> `reframe` | Real proof -> `principle-prove-it-works`.",
    "- User-invoked gates: `/ask-skills`, `/setup-repo`, `/grill-with-docs`, `/interrogate`, `/qa-audit`, `/retro`, `/agent-audit`, `/chief-of-staff`.",
  ];
  if (hasBrainIndex) {
    lines.push("- Memory vault detected: read `brain/index.md` first (`brain-memory`).");
  }
  console.log(lines.join("\n"));
}
