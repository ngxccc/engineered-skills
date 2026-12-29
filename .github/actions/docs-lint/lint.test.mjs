import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { checkContent, hasCompoundJoiner } from "./lint.mjs";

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
