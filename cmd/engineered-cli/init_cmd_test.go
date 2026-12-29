package main

import (
	"bytes"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func setupFakePluginKit(t *testing.T) string {
	t.Helper()
	kit := t.TempDir()
	mustWrite := func(rel, content string, perm os.FileMode) {
		p := filepath.Join(kit, rel)
		if err := os.MkdirAll(filepath.Dir(p), 0o755); err != nil {
			t.Fatal(err)
		}
		if err := os.WriteFile(p, []byte(content), perm); err != nil {
			t.Fatal(err)
		}
	}
	mustWrite("plugin.json", `{"name":"engineered-skills","version":"1.0.0"}`, 0o644)
	mustWrite("package.json", `{"name":"engineered-skills","private":true}`, 0o644)
	mustWrite("hooks.json", `{}`, 0o644)
	mustWrite("rules/AGENTS.md", "# Router\n", 0o644)
	mustWrite("hooks/session-start.mjs", "#!/usr/bin/env node\n", 0o755)
	mustWrite("hooks/hooks.json", `{}`, 0o644)
	mustWrite(".claude-plugin/plugin.json", `{"name":"engineered-skills"}`, 0o644)
	mustWrite(".cursor-plugin/plugin.json", `{"name":"engineered-skills","rules":"./rules"}`, 0o644)
	mustWrite(".cursor-plugin/rules/router.mdc", "---\nalwaysApply: true\n---\n", 0o644)
	mustWrite("skills/demo/SKILL.md", "---\nname: demo\ndescription: d\ncategory: engineering\nstatus: stable\n---\n", 0o644)
	mustWrite("README.md", "should not be copied", 0o644)
	return kit
}

func TestInitAgyDestIdempotentAndForce(t *testing.T) {
	kit := setupFakePluginKit(t)
	dest := filepath.Join(t.TempDir(), "plugin-out")

	var out, errOut bytes.Buffer
	if err := run([]string{"init", "agy", "--kit-path", kit, "--dest", dest}, &out, &errOut); err != nil {
		t.Fatalf("init agy failed: %v (stderr=%s)", err, errOut.String())
	}
	if _, err := os.Stat(filepath.Join(dest, "plugin.json")); err != nil {
		t.Fatalf("expected plugin.json: %v", err)
	}
	if _, err := os.Stat(filepath.Join(dest, "README.md")); err == nil {
		t.Fatalf("did not expect README.md inside plugin bundle")
	}
	fi, err := os.Stat(filepath.Join(dest, "hooks", "session-start.mjs"))
	if err != nil {
		t.Fatalf("expected hook script: %v", err)
	}
	if fi.Mode().Perm()&0o111 == 0 {
		t.Fatalf("expected executable bit preserved on hook script, got %v", fi.Mode().Perm())
	}

	marker := filepath.Join(dest, "stale.txt")
	if err := os.WriteFile(marker, []byte("keep"), 0o644); err != nil {
		t.Fatal(err)
	}
	out.Reset()
	if err := run([]string{"init", "agy", "--kit-path", kit, "--dest", dest}, &out, &errOut); err != nil {
		t.Fatalf("second init agy without --force failed: %v", err)
	}
	if !strings.Contains(out.String(), "--force") {
		t.Fatalf("expected --force hint, got: %s", out.String())
	}
	if _, err := os.Stat(marker); err != nil {
		t.Fatalf("expected marker preserved without --force: %v", err)
	}

	out.Reset()
	if err := run([]string{"init", "agy", "--force", "--kit-path", kit, "--dest", dest}, &out, &errOut); err != nil {
		t.Fatalf("init agy --force failed: %v", err)
	}
	if _, err := os.Stat(marker); err == nil {
		t.Fatalf("expected stale marker removed with --force")
	}
}

func TestInitClaudeCursorOmpProject(t *testing.T) {
	kit := setupFakePluginKit(t)
	proj := t.TempDir()

	var out, errOut bytes.Buffer
	if err := run([]string{"init", "all", "--project", proj, "--kit-path", kit, "--force"}, &out, &errOut); err != nil {
		t.Fatalf("init all --project failed: %v (stderr=%s)", err, errOut.String())
	}

	expectFiles := []string{
		filepath.Join(proj, ".agents", "plugins", "engineered-skills", "plugin.json"),
		filepath.Join(proj, ".claude", "plugins", "engineered-skills", ".claude-plugin", "plugin.json"),
		filepath.Join(proj, ".claude", "plugins", "engineered-skills", "hooks", "hooks.json"),
		filepath.Join(proj, ".cursor", "plugins", "engineered-skills", ".cursor-plugin", "rules", "router.mdc"),
		filepath.Join(proj, ".omp", "plugins", "engineered-skills", "package.json"),
		filepath.Join(proj, ".omp", "plugins", "engineered-skills", "AGENTS.md"),
		filepath.Join(proj, ".omp", "plugins", "engineered-skills", "skills", "demo", "SKILL.md"),
	}
	for _, p := range expectFiles {
		if _, err := os.Stat(p); err != nil {
			t.Fatalf("expected %s: %v", p, err)
		}
	}
}

func TestInitAgyProjectDryRunAndErrors(t *testing.T) {
	kit := setupFakePluginKit(t)
	proj := t.TempDir()

	var out, errOut bytes.Buffer
	if err := run([]string{"init", "agy", "--project", proj, "--kit-path", kit, "--dry-run"}, &out, &errOut); err != nil {
		t.Fatalf("dry-run failed: %v", err)
	}
	expected := filepath.Join(proj, ".agents", "plugins", "engineered-skills")
	if !strings.Contains(out.String(), expected) {
		t.Fatalf("expected dry-run to mention %s, got: %s", expected, out.String())
	}
	if _, err := os.Stat(expected); err == nil {
		t.Fatalf("dry-run must not write %s", expected)
	}

	out.Reset()
	if err := run([]string{"init", "--help"}, &out, &errOut); err != nil {
		t.Fatalf("init --help failed: %v", err)
	}
	if !strings.Contains(out.String(), "engineered-cli init <agy|claude|cursor|omp|all>") {
		t.Fatalf("unexpected help text: %s", out.String())
	}
	if err := run([]string{"init"}, &out, &errOut); err == nil {
		t.Fatalf("expected error on missing target")
	}
	if err := run([]string{"init", "unknown"}, &out, &errOut); err == nil {
		t.Fatalf("expected error on unknown target")
	}
	if err := run([]string{"init", "all", "--dest", filepath.Join(t.TempDir(), "x")}, &out, &errOut); err == nil {
		t.Fatalf("expected error combining 'all' with --dest")
	}
}
