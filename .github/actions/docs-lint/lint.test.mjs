import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { checkContent, hasCompoundJoiner, lintRoot } from "./lint.mjs";

const dir = dirname(fileURLToPath(import.meta.url));
const fixtures = JSON.parse(readFileSync(join(dir, "fixtures.json"), "utf8"));

test("shared joinerCases match fixtures.json", () => {
  for (const tc of fixtures.joinerCases) {
    assert.equal(hasCompoundJoiner(tc.text), tc.expected, `joiner case: ${tc.text}`);
  }
});

for (const tc of fixtures.contentCases) {
  test(`shared contentCase: ${tc.name}`, () => {
    const got = checkContent(tc.path, tc.content).map((v) => ({
      line: v.line,
      kind: v.kind,
    }));
    assert.deepEqual(got, tc.expected);
  });
}

test("lintRoot walks recursively while skipping generated and vendor directories", () => {
  const root = mkdtempSync(join(tmpdir(), "docslint-skip-"));
  try {
    mkdirSync(join(root, "node_modules", "pkg"), { recursive: true });
    mkdirSync(join(root, ".git"), { recursive: true });
    mkdirSync(join(root, "docs", "nested"), { recursive: true });

    writeFileSync(join(root, "node_modules", "pkg", "README.md"), "# Foo & Bar\n");
    writeFileSync(join(root, ".git", "notes.md"), "# Foo and Bar\n");
    writeFileSync(join(root, "docs", "nested", "guide.md"), "# API & Errors\n");

    const violations = lintRoot(root, ["."]);
    assert.deepEqual(
      violations.map((v) => v.file),
      ["docs/nested/guide.md"],
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
