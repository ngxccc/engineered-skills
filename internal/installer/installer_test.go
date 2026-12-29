package installer

import (
	"os"
	"path/filepath"
	"slices"
	"testing"

	"engineered-skills/internal/config"
)

func setupKitAndProject(t *testing.T, skillNames ...string) (kitDir, projDir string) {
	t.Helper()
	kitDir = t.TempDir()
	projDir = t.TempDir()
	for _, name := range skillNames {
		skillDir := filepath.Join(kitDir, "skills", name)
		if err := os.MkdirAll(skillDir, 0o755); err != nil {
			t.Fatal(err)
		}
		if err := os.WriteFile(filepath.Join(skillDir, "SKILL.md"), []byte("---\nname: "+name+"\ndescription: test\ncategory: engineering\nstatus: stable\n---\n"), 0o644); err != nil {
			t.Fatal(err)
		}
	}
	t.Chdir(projDir)
	return kitDir, projDir
}

func TestEnableAndDisableSkills(t *testing.T) {
	kitDir, projDir := setupKitAndProject(t, "git-flow", "unslop")

	enabled, err := EnableSkills(kitDir, []string{"git-flow"}, false, []string{"agents"})
	if err != nil {
		t.Fatalf("EnableSkills failed: %v", err)
	}
	if !slices.Contains(enabled, "git-flow") || !slices.Contains(enabled, "unslop") {
		t.Fatalf("expected git-flow and transitive dep unslop, got %v", enabled)
	}

	linkPath := filepath.Join(projDir, ".agents", "skills", "git-flow")
	target, err := os.Readlink(linkPath)
	if err != nil {
		t.Fatalf("expected symlink at %s: %v", linkPath, err)
	}
	if target != filepath.Join(kitDir, "skills", "git-flow") {
		t.Fatalf("unexpected symlink target: %s", target)
	}

	disabled, err := DisableSkills([]string{"git-flow"}, false, []string{"agents"})
	if err != nil {
		t.Fatalf("DisableSkills failed: %v", err)
	}
	if !slices.Equal(disabled, []string{"git-flow"}) {
		t.Fatalf("expected [git-flow] disabled, got %v", disabled)
	}
	if _, err := os.Lstat(linkPath); !os.IsNotExist(err) {
		t.Fatalf("expected %s to be removed, stat err=%v", linkPath, err)
	}
}

func TestApplyCopyModeAndApplySymlinkMode(t *testing.T) {
	kitDir, projDir := setupKitAndProject(t, "tdd")

	copyCfg := &config.Config{
		KitRepoPath: kitDir,
		InstallMode: "copy",
		Targets:     []string{"claude"},
	}
	copyCfg.Skills.Include = []string{"tdd"}
	ApplyCopyMode(copyCfg)

	copiedSkill := filepath.Join(projDir, ".claude", "skills", "tdd", "SKILL.md")
	if fi, err := os.Lstat(filepath.Join(projDir, ".claude", "skills", "tdd")); err != nil || fi.Mode()&os.ModeSymlink != 0 {
		t.Fatalf("expected real directory in copy mode, err=%v", err)
	}
	if _, err := os.Stat(copiedSkill); err != nil {
		t.Fatalf("expected copied SKILL.md at %s: %v", copiedSkill, err)
	}

	symCfg := &config.Config{
		KitRepoPath: kitDir,
		InstallMode: "symlink",
		Targets:     []string{"agents"},
	}
	symCfg.Skills.Include = []string{"tdd"}
	ApplySymlinkMode(symCfg)

	symSkill := filepath.Join(projDir, ".agents", "skills", "tdd")
	if fi, err := os.Lstat(symSkill); err != nil || fi.Mode()&os.ModeSymlink == 0 {
		t.Fatalf("expected symlink at %s, err=%v", symSkill, err)
	}
}

func TestEnableSkillsWithCopyMode(t *testing.T) {
	kitDir, projDir := setupKitAndProject(t, "no-comments")

	enabled, err := EnableSkillsWithMode(kitDir, []string{"no-comments"}, false, []string{"agents"}, "copy")
	if err != nil {
		t.Fatalf("EnableSkillsWithMode(copy) failed: %v", err)
	}
	if !slices.Equal(enabled, []string{"no-comments"}) {
		t.Fatalf("unexpected enabled list: %v", enabled)
	}

	dest := filepath.Join(projDir, ".agents", "skills", "no-comments")
	fi, err := os.Lstat(dest)
	if err != nil {
		t.Fatalf("expected copied dir at %s: %v", dest, err)
	}
	if fi.Mode()&os.ModeSymlink != 0 || !fi.IsDir() {
		t.Fatalf("expected real directory (not symlink) at %s", dest)
	}
	if _, err := os.Stat(filepath.Join(dest, "SKILL.md")); err != nil {
		t.Fatalf("expected SKILL.md inside copied dir: %v", err)
	}
}
