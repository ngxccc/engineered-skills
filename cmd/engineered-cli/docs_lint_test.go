package main

import (
	"bytes"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestRunDocsLintSubcommand(t *testing.T) {
	dir := t.TempDir()
	tmplDir := filepath.Join(dir, ".github", "ISSUE_TEMPLATE")
	if err := os.MkdirAll(tmplDir, 0o755); err != nil {
		t.Fatalf("mkdir: %v", err)
	}
	badFile := filepath.Join(tmplDir, "bug_report.yml")
	if err := os.WriteFile(badFile, []byte("name: Bug\nbody:\n  - type: textarea\n    attributes:\n      label: Reproduction & Environment\n"), 0o644); err != nil {
		t.Fatalf("write bad file: %v", err)
	}

	var out, errBuf bytes.Buffer
	err := run([]string{"docs-lint", dir}, &out, &errBuf)
	if err == nil {
		t.Fatalf("expected docs-lint failure for compound label, got nil")
	}
	if !strings.Contains(errBuf.String(), "Reproduction & Environment") {
		t.Fatalf("expected violation details in stderr, got: %s", errBuf.String())
	}

	if err := os.WriteFile(badFile, []byte("name: Bug\nbody:\n  - type: textarea\n    attributes:\n      label: Reproduction\n"), 0o644); err != nil {
		t.Fatalf("write clean file: %v", err)
	}

	out.Reset()
	errBuf.Reset()
	if err := run([]string{"docs-lint", dir}, &out, &errBuf); err != nil {
		t.Fatalf("expected docs-lint pass, got error: %v (stderr=%s)", err, errBuf.String())
	}
	if !strings.Contains(out.String(), "docs-lint: ok") {
		t.Fatalf("expected ok output, got: %s", out.String())
	}
}
