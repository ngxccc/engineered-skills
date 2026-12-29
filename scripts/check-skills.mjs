import { existsSync, readFileSync, readdirSync } from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";
import { parseDocument } from "yaml";

const root = new URL("..", import.meta.url).pathname;
const validCategories = new Set(["engineering", "productivity", "misc"]);
const validStatuses = new Set(["stable", "beta", "deprecated"]);
const requiredDocsHeadings = [
  "## What it does",
  "## When to reach for it",
  "## Common questions",
  "## It's working if",
];
const slopPattern =
  /\b(delve|tapestry|testament|vibrant|pivotal|showcase|underscore|landscape|foster|crucial|additionally|utilize|serves as|stands as|in order to|it is important to note|I hope this helps|Let me know if)\b/gi;

function findSlopHits(markdown) {
  const unquoted = stripCode(markdown).replace(/"[^"\n]*"/g, "");
  return [...new Set([...unquoted.matchAll(slopPattern)].map((m) => m[0].toLowerCase()))];
}

function* skillFiles(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* skillFiles(path);
    else if (entry.name === "SKILL.md") yield path;
  }
}

function stripCode(markdown) {
  return markdown.replace(/```[\s\S]*?```/g, "").replace(/`[^`\n]+`/g, "");
}

const topReadme = readFileSync(join(root, "README.md"), "utf8");
const errors = [];
const warnings = [];
let count = 0;

for (const entry of readdirSync(join(root, "skills"), { withFileTypes: true })) {
  if (entry.name.startsWith(".")) continue;
  const full = join(root, "skills", entry.name);
  if (!entry.isDirectory()) {
    errors.push(
      `skills/${entry.name}: unexpected file directly in skills/ (flat skills/<name>/SKILL.md required)`,
    );
    continue;
  }
  if (!existsSync(join(full, "SKILL.md"))) {
    errors.push(`skills/${entry.name}: missing SKILL.md (nested bucket folders are not allowed)`);
  }
}

for (const file of skillFiles(join(root, "skills"))) {
  count++;
  const rel = relative(root, file);
  const parts = rel.split("/");
  if (parts.length !== 3 || parts[0] !== "skills" || parts[2] !== "SKILL.md") {
    errors.push(`${rel}: must live at flat path skills/<name>/SKILL.md`);
    continue;
  }

  const dirName = basename(dirname(file));
  const raw = readFileSync(file, "utf8");

  const fmMatch = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!fmMatch) {
    errors.push(`${rel}: missing YAML frontmatter block`);
    continue;
  }

  const doc = parseDocument(fmMatch[1], { strict: true, uniqueKeys: true });
  if (doc.errors.length > 0) {
    errors.push(`${rel}: invalid YAML frontmatter: ${doc.errors[0].message.split("\n")[0]}`);
    continue;
  }

  const data = doc.toJS();
  for (const key of ["name", "description", "category", "status"]) {
    if (typeof data?.[key] !== "string" || data[key].trim() === "") {
      errors.push(`${rel}: missing \`${key}\``);
    }
  }

  if (typeof data?.name === "string" && data.name !== dirName) {
    errors.push(`${rel}: frontmatter name "${data.name}" does not match directory "${dirName}"`);
  }
  if (typeof data?.category === "string" && !validCategories.has(data.category)) {
    errors.push(
      `${rel}: invalid category "${data.category}" (expected engineering | productivity | misc)`,
    );
  }
  if (typeof data?.status === "string" && !validStatuses.has(data.status)) {
    errors.push(`${rel}: invalid status "${data.status}" (expected stable | beta | deprecated)`);
  }

  const body = fmMatch[2];
  if (body.trim() === "") {
    errors.push(`${rel}: empty skill body`);
  }

  const plainBody = stripCode(body);
  if (!/^#{1,2}\s+\S/m.test(plainBody)) {
    errors.push(`${rel}: missing top-level heading (# or ##)`);
  }

  if (/\b(TBD|FIXME:)\b/.test(plainBody)) {
    errors.push(`${rel}: contains placeholder token (TBD/FIXME:)`);
  }

  if (/\s+—\s+/.test(plainBody)) {
    errors.push(`${rel}: contains em-dash connector ( — ); use comma, colon, or period`);
  }

  if (dirName !== "unslop") {
    const slopHits = findSlopHits(body);
    if (slopHits.length > 0) {
      errors.push(`${rel}: contains AI slop wording (${slopHits.join(", ")}); run /unslop`);
    }
  }

  const linkRe = /\[[^\]]+\]\(([^)#\s]+)(?:#[^)]*)?\)/g;
  for (const m of plainBody.matchAll(linkRe)) {
    const target = m[1];
    if (/^https?:\/\//.test(target) || target.startsWith("mailto:") || target.startsWith("<")) {
      continue;
    }
    const resolved = resolve(dirname(file), target);
    if (!existsSync(resolved)) {
      errors.push(`${rel}: broken relative link (${target})`);
    }
  }

  const lineCount = raw.split(/\r?\n/).length;
  if (lineCount > 200) {
    warnings.push(`${rel}: ${lineCount} lines (>200; consider moving detail to references/)`);
  }

  const skillLink = `./skills/${dirName}/SKILL.md`;
  if (
    data?.status === "stable" &&
    (data?.category === "engineering" || data?.category === "productivity")
  ) {
    if (!topReadme.includes(skillLink)) {
      errors.push(`${rel}: stable skill missing link (${skillLink}) in README.md`);
    }
    const docsPath = join(root, "docs", data.category, `${dirName}.md`);
    if (!existsSync(docsPath)) {
      errors.push(`${rel}: stable skill missing docs page at docs/${data.category}/${dirName}.md`);
    } else {
      const docsText = readFileSync(docsPath, "utf8");
      for (const h2 of requiredDocsHeadings) {
        if (!docsText.includes(h2)) {
          errors.push(`docs/${data.category}/${dirName}.md: missing required section "${h2}"`);
        }
      }
      const docsSlop = findSlopHits(docsText);
      if (docsSlop.length > 0) {
        errors.push(
          `docs/${data.category}/${dirName}.md: contains AI slop wording (${docsSlop.join(", ")}); run /unslop`,
        );
      }
    }
  } else if (data?.status === "beta" || data?.status === "deprecated") {
    if (topReadme.includes(skillLink)) {
      errors.push(`${rel}: ${data.status} skill must not be listed in README.md`);
    }
  }

  const isUserInvoked = data?.["disable-model-invocation"] === true;
  const openAiYamlPath = join(dirname(file), "agents", "openai.yaml");
  if (existsSync(openAiYamlPath)) {
    const yamlDoc = parseDocument(readFileSync(openAiYamlPath, "utf8"), {
      strict: true,
      uniqueKeys: true,
    });
    if (yamlDoc.errors.length > 0) {
      errors.push(
        `skills/${dirName}/agents/openai.yaml: invalid YAML: ${yamlDoc.errors[0].message.split("\n")[0]}`,
      );
    } else {
      const yamlData = yamlDoc.toJS();
      const allowImplicit = yamlData?.policy?.allow_implicit_invocation;
      if (isUserInvoked && allowImplicit !== false) {
        errors.push(
          `skills/${dirName}/agents/openai.yaml: user-invoked skill requires policy.allow_implicit_invocation: false`,
        );
      } else if (!isUserInvoked && allowImplicit === false) {
        errors.push(
          `${rel}: agents/openai.yaml sets policy.allow_implicit_invocation: false, so SKILL.md requires disable-model-invocation: true`,
        );
      }
    }
  } else if (isUserInvoked) {
    errors.push(
      `skills/${dirName}/agents/openai.yaml: missing for user-invoked skill (set policy.allow_implicit_invocation: false)`,
    );
  }
}

for (const w of warnings) {
  console.warn(`WARN  ${w}`);
}

if (errors.length > 0) {
  for (const e of errors) {
    console.error(`ERROR ${e}`);
  }
  console.error(`\n${errors.length} strict skill lint error(s) across ${count} skills.`);
  process.exit(1);
}

console.log(`Checked ${count} skills: 0 errors, ${warnings.length} warning(s).`);
