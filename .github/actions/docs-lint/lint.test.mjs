import assert from "node:assert/strict";
import test from "node:test";
import { checkContent, hasCompoundJoiner } from "./lint.mjs";

test("hasCompoundJoiner detects standalone 'and' and '&' outside backticks", () => {
  assert.equal(hasCompoundJoiner("Reproduction & Environment"), true);
  assert.equal(hasCompoundJoiner("Reproduction and Environment"), true);
  assert.equal(hasCompoundJoiner("OS and Go version"), true);
  assert.equal(hasCompoundJoiner("Reproduction"), false);
  assert.equal(hasCompoundJoiner("Standards"), false);
  assert.equal(hasCompoundJoiner("Run `make fmt-check && make lint`"), false);
});

test("checkContent flags compound YAML labels, headings, and template fields", () => {
  const yamlSample = `
name: "Lint, Test & Build"
body:
  - type: textarea
    attributes:
      label: Reproduction and Environment
      value: |
        ### Environment & Error Codes
        - OS and Go version:
        - OS:
`;
  const violations = checkContent(".github/ISSUE_TEMPLATE/bug_report.yml", yamlSample);
  assert.equal(violations.length, 4);
  assert.deepEqual(
    violations.map((v) => v.kind),
    ["yaml name", "yaml label", "template heading", "template field"],
  );
});

test("checkContent flags compound Markdown headings and bold list labels while ignoring code fences", () => {
  const mdSample = [
    "# API Design and Error Handling",
    "",
    "- **Issue tracking & tickets** -> docs/standards/issue-tracker.md",
    "- Normal prose with `make fmt-check && make lint` and tests.",
    "```markdown",
    "# Ignored & Fenced Heading",
    "```",
  ].join("\n");

  const violations = checkContent("docs/standards/api.md", mdSample);
  assert.equal(violations.length, 2);
  assert.deepEqual(
    violations.map((v) => v.kind),
    ["markdown heading", "markdown label"],
  );
});

test("checkContent passes single-concept split labels and headings", () => {
  const yamlSample = `
name: "Verify"
body:
  - type: textarea
    attributes:
      label: Reproduction
      value: |
        - OS:
        - Go version:
`;
  assert.equal(checkContent(".github/ISSUE_TEMPLATE/bug_report.yml", yamlSample).length, 0);

  const mdSample = "# API Contracts\n\n- **Issue Tracking** -> docs/standards/issue-tracker.md\n";
  assert.equal(checkContent("AGENTS.md", mdSample).length, 0);
});
