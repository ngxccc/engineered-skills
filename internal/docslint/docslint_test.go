package docslint

import (
	"encoding/json"
	"os"
	"path/filepath"
	"testing"
)

type sharedFixtures struct {
	JoinerCases []struct {
		Text     string `json:"text"`
		Expected bool   `json:"expected"`
	} `json:"joinerCases"`
	ContentCases []struct {
		Name     string `json:"name"`
		Path     string `json:"path"`
		Content  string `json:"content"`
		Expected []struct {
			Line int    `json:"line"`
			Kind string `json:"kind"`
		} `json:"expected"`
	} `json:"contentCases"`
}

func TestSharedFixturesParity(t *testing.T) {
	fixturePath := filepath.Join("..", "..", ".github", "actions", "docs-lint", "fixtures.json")
	raw, err := os.ReadFile(fixturePath)
	if err != nil {
		t.Fatalf("read shared fixtures: %v", err)
	}
	var fixtures sharedFixtures
	if err := json.Unmarshal(raw, &fixtures); err != nil {
		t.Fatalf("parse shared fixtures: %v", err)
	}

	for _, tc := range fixtures.JoinerCases {
		if got := HasCompoundJoiner(tc.Text); got != tc.Expected {
			t.Errorf("HasCompoundJoiner(%q) = %v, want %v", tc.Text, got, tc.Expected)
		}
	}

	for _, tc := range fixtures.ContentCases {
		t.Run(tc.Name, func(t *testing.T) {
			got := CheckContent(tc.Path, tc.Content)
			if len(got) != len(tc.Expected) {
				t.Fatalf("got %d violations (%+v), want %d (%+v)", len(got), got, len(tc.Expected), tc.Expected)
			}
			for i, want := range tc.Expected {
				if got[i].Line != want.Line || got[i].Kind != want.Kind {
					t.Errorf("violation[%d] = {line:%d kind:%q}, want {line:%d kind:%q}",
						i, got[i].Line, got[i].Kind, want.Line, want.Kind)
				}
			}
		})
	}
}

func TestLintRootSkipsGeneratedAndVendorDirs(t *testing.T) {
	root := t.TempDir()
	for _, rel := range []string{
		filepath.Join("node_modules", "pkg", "README.md"),
		filepath.Join(".git", "notes.md"),
		filepath.Join("docs", "nested", "guide.md"),
	} {
		full := filepath.Join(root, rel)
		if err := os.MkdirAll(filepath.Dir(full), 0o755); err != nil {
			t.Fatalf("mkdir: %v", err)
		}
		if err := os.WriteFile(full, []byte("# API & Errors\n"), 0o644); err != nil {
			t.Fatalf("write %s: %v", rel, err)
		}
	}

	got, err := LintRoot(root, []string{"."})
	if err != nil {
		t.Fatalf("LintRoot: %v", err)
	}
	if len(got) != 1 || got[0].File != "docs/nested/guide.md" {
		t.Fatalf("expected only docs/nested/guide.md, got %+v", got)
	}
}
