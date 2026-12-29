package config

import (
	"os"
	"path/filepath"
	"slices"
	"testing"
)

func createTestKitRepo(t *testing.T, skills map[string]string) string {
	t.Helper()
	root := t.TempDir()
	for name, category := range skills {
		dir := filepath.Join(root, "skills", name)
		if err := os.MkdirAll(dir, 0o755); err != nil {
			t.Fatal(err)
		}
		content := "---\nname: " + name + "\ndescription: test\ncategory: " + category + "\nstatus: stable\n---\n"
		if err := os.WriteFile(filepath.Join(dir, "SKILL.md"), []byte(content), 0o644); err != nil {
			t.Fatal(err)
		}
	}
	return root
}

func TestGetProfileSkillsAndResolveDependencies(t *testing.T) {
	all := []SkillInfo{
		{Name: "ask-skills", Category: "misc"},
		{Name: "git-flow", Category: "engineering"},
		{Name: "unslop", Category: "productivity"},
		{Name: "diagnosing-bugs", Category: "engineering"},
		{Name: "tdd", Category: "engineering"},
		{Name: "dashboard-ui", Category: "engineering"},
	}

	got, ok := GetProfileSkills("core", all)
	if !ok {
		t.Fatal("expected core profile to exist")
	}
	for _, want := range []string{"ask-skills", "skill-router", "git-flow", "diagnosing-bugs", "tdd"} {
		if !slices.Contains(got, want) {
			t.Errorf("core profile missing %q in %v", want, got)
		}
	}

	full, ok := GetProfileSkills("full", all)
	if !ok || len(full) != len(all) {
		t.Fatalf("expected full profile to return all %d skills, got %v (ok=%v)", len(all), full, ok)
	}

	if _, ok := GetProfileSkills("nonexistent", all); ok {
		t.Fatal("expected nonexistent profile to return ok=false")
	}

	deps := ResolveDependencies([]string{"implement"})
	for _, want := range []string{"implement", "code-review", "blast-radius", "principle-build-the-lever", "principle-make-operations-idempotent"} {
		if !slices.Contains(deps, want) {
			t.Errorf("ResolveDependencies(implement) missing %q in %v", want, deps)
		}
	}
}

func TestNormalizeGlobalTargetsAndResolveTargetDirs(t *testing.T) {
	targets, err := NormalizeGlobalTargets([]string{"all"})
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if !slices.Equal(targets, []string{"claude", "omp", "agents"}) {
		t.Fatalf("unexpected normalized all targets: %v", targets)
	}

	if _, err := NormalizeGlobalTargets([]string{"unknown"}); err == nil {
		t.Fatal("expected error for unknown target")
	}

	dirs, norm, err := ResolveTargetDirs([]string{"agents", "claude"}, false)
	if err != nil {
		t.Fatalf("ResolveTargetDirs failed: %v", err)
	}
	if !slices.Equal(norm, []string{"agents", "claude"}) {
		t.Fatalf("unexpected norm: %v", norm)
	}
	if !slices.Equal(dirs, []string{".agents/skills", ".claude/skills"}) {
		t.Fatalf("unexpected dirs: %v", dirs)
	}
}

func TestDiscoverSkillsAndSaveLoadConfig(t *testing.T) {
	kit := createTestKitRepo(t, map[string]string{
		"alpha": "engineering",
		"beta":  "productivity",
	})

	skills := DiscoverSkills(kit)
	if len(skills) != 2 {
		t.Fatalf("expected 2 skills, got %d", len(skills))
	}
	if skills[0].Name != "alpha" || skills[0].Category != "Engineering" {
		t.Errorf("unexpected first skill: %+v", skills[0])
	}
	if skills[1].Name != "beta" || skills[1].Category != "Productivity" {
		t.Errorf("unexpected second skill: %+v", skills[1])
	}
	if got := SkillSourcePath(kit, "alpha"); got != filepath.Join("skills", "alpha") {
		t.Errorf("unexpected SkillSourcePath: %q", got)
	}

	proj := t.TempDir()
	t.Chdir(proj)

	cfg := &Config{
		KitRepoPath: kit,
		InstallMode: "symlink",
		Targets:     []string{"agents"},
	}
	cfg.Skills.Include = []string{"alpha"}
	if err := SaveConfigWithScope(cfg, false); err != nil {
		t.Fatalf("SaveConfigWithScope failed: %v", err)
	}
	loaded := LoadConfigWithScope(false)
	if loaded == nil {
		t.Fatal("expected LoadConfigWithScope to load saved config")
	}
	if loaded.KitRepoPath != kit || !slices.Equal(loaded.Skills.Include, []string{"alpha"}) {
		t.Fatalf("loaded config mismatch: %+v", loaded)
	}
}

func TestSkillTreeGroup(t *testing.T) {
	cases := map[string]string{
		"git-flow":                  "Core",
		"architect":                 "Plan",
		"implement":                 "Build",
		"qa-audit":                  "Verify",
		"principle-build-the-lever": "Principles",
		"dashboard-ui":              "Frontend",
		"unslop":                    "Writing",
		"wizard":                    "Build",
		"unmapped-skill":            "Other",
	}
	for skill, want := range cases {
		if got := SkillTreeGroup(skill); got != want {
			t.Errorf("SkillTreeGroup(%q) = %q, want %q", skill, got, want)
		}
	}
}
