package main

import (
	"errors"
	"flag"
	"fmt"
	"io"
	"os"
	"os/exec"
	"path/filepath"
	"strings"

	"engineered-skills/internal/config"
)

const pluginName = "engineered-skills"

type targetSpec struct {
	name             string
	cliBin           string
	globalSubPath    string
	projectSubPath   string
	requiredInSource []string
	bundleEntries    []string
	copyRulesAsRoot  bool
}

var initTargets = map[string]targetSpec{
	"agy": {
		name:             "agy",
		cliBin:           "agy",
		globalSubPath:    filepath.Join(".gemini", "config", "plugins", pluginName),
		projectSubPath:   filepath.Join(".agents", "plugins", pluginName),
		requiredInSource: []string{"plugin.json", "skills"},
		bundleEntries:    []string{"plugin.json", "hooks.json", "rules", "hooks", "skills"},
	},
	"claude": {
		name:             "claude",
		globalSubPath:    filepath.Join(".claude", "plugins", pluginName),
		projectSubPath:   filepath.Join(".claude", "plugins", pluginName),
		requiredInSource: []string{filepath.Join(".claude-plugin", "plugin.json"), "skills"},
		bundleEntries:    []string{".claude-plugin", "hooks", "skills"},
	},
	"cursor": {
		name:             "cursor",
		globalSubPath:    filepath.Join(".cursor", "plugins", pluginName),
		projectSubPath:   filepath.Join(".cursor", "plugins", pluginName),
		requiredInSource: []string{filepath.Join(".cursor-plugin", "plugin.json"), "skills"},
		bundleEntries:    []string{".cursor-plugin", "skills"},
	},
	"omp": {
		name:             "omp",
		cliBin:           "omp",
		globalSubPath:    filepath.Join(".omp", "agent", "plugins", pluginName),
		projectSubPath:   filepath.Join(".omp", "plugins", pluginName),
		requiredInSource: []string{"package.json", "skills"},
		bundleEntries:    []string{"package.json", "skills"},
		copyRulesAsRoot:  true,
	},
}

var allInitTargetOrder = []string{"agy", "claude", "cursor", "omp"}

func printInitUsage(w io.Writer) {
	fmt.Fprint(w, `Usage: engineered-cli init <agy|claude|cursor|omp|all> [options]

Install or force-reinstall the engineered-skills plugin from the kit repository.

Targets:
  agy       Antigravity native plugin (uses 'agy plugin' globally, else copies bundle)
  claude    Claude Code plugin bundle (.claude-plugin, hooks, skills)
  cursor    Cursor plugin bundle (.cursor-plugin, skills)
  omp       Oh My Pi plugin (uses 'omp plugin' globally, else copies bundle + AGENTS.md)
  all       Run init for agy, claude, cursor, and omp

Options:
  --global                  Install globally (default)
  --project <dir>           Install into <dir>'s host plugin directory
  --dest <dir>              Install into an explicit destination directory (single target)
  --kit-path <dir>          Source kit repository path (default: auto-resolved)
  --force                   Overwrite existing installation (clean reinstall)
  --dry-run                 Print planned actions without writing or calling host CLIs
  -h, --help                Show this help message

Examples:
  engineered-cli init agy --force
  engineered-cli init omp --force
  engineered-cli init claude --project . --force
  engineered-cli init all --force --dry-run
`)
}

func runInit(args []string, stdout, stderr io.Writer) error {
	var (
		global     = true
		projectDir string
		destDir    string
		kitPathOpt string
		force      bool
		dryRun     bool
	)

	fs := flag.NewFlagSet("init", flag.ContinueOnError)
	fs.SetOutput(stderr)
	fs.Usage = func() { printInitUsage(stdout) }
	fs.BoolVar(&global, "global", true, "Install globally")
	fs.StringVar(&projectDir, "project", "", "Install into <dir>'s host plugin directory")
	fs.StringVar(&projectDir, "p", "", "Alias for --project")
	fs.StringVar(&destDir, "dest", "", "Install into an explicit destination directory")
	fs.StringVar(&kitPathOpt, "kit-path", "", "Source kit repository path")
	fs.BoolVar(&force, "force", false, "Overwrite existing installation")
	fs.BoolVar(&dryRun, "dry-run", false, "Print planned actions without making changes")

	// Accept target either before or after flags (e.g. `init agy --force` or `init --force agy`).
	var reordered []string
	var positional []string
	takesValue := map[string]bool{
		"--project": true, "-p": true,
		"--dest": true, "--kit-path": true,
	}
	for i := 0; i < len(args); i++ {
		a := args[i]
		if a == "-h" || a == "--help" {
			printInitUsage(stdout)
			return nil
		}
		if strings.HasPrefix(a, "-") {
			reordered = append(reordered, a)
			if takesValue[a] && i+1 < len(args) {
				i++
				reordered = append(reordered, args[i])
			}
			continue
		}
		positional = append(positional, a)
	}
	if err := fs.Parse(reordered); err != nil {
		if errors.Is(err, flag.ErrHelp) {
			return nil
		}
		return err
	}
	if len(positional) == 0 {
		return fmt.Errorf("missing target (expected agy|claude|cursor|omp|all; run 'engineered-cli init --help')")
	}
	if len(positional) > 1 {
		return fmt.Errorf("unexpected extra argument %q", positional[1])
	}

	rawTarget := strings.ToLower(strings.TrimSpace(positional[0]))
	var targets []string
	if rawTarget == "all" {
		if destDir != "" {
			return fmt.Errorf("--dest cannot be used with target 'all'")
		}
		targets = allInitTargetOrder
	} else {
		if _, ok := initTargets[rawTarget]; !ok {
			return fmt.Errorf("unknown target %q (expected agy|claude|cursor|omp|all)", rawTarget)
		}
		targets = []string{rawTarget}
	}

	if projectDir != "" || destDir != "" {
		global = false
	}

	kitPath := config.ResolveKitRepoPath(kitPathOpt, global)
	for _, t := range targets {
		spec := initTargets[t]
		if err := validatePluginSource(kitPath, spec); err != nil {
			return err
		}
		if err := runSingleInit(spec, kitPath, global, projectDir, destDir, force, dryRun, stdout, stderr); err != nil {
			return err
		}
	}
	return nil
}

func validatePluginSource(kitPath string, spec targetSpec) error {
	for _, req := range spec.requiredInSource {
		p := filepath.Join(kitPath, req)
		if _, err := os.Stat(p); err != nil {
			return fmt.Errorf("kit repository at %s is missing %s for target %q", kitPath, req, spec.name)
		}
	}
	return nil
}

func runSingleInit(spec targetSpec, kitPath string, global bool, projectDir, destDir string, force, dryRun bool, stdout, stderr io.Writer) error {
	if global && spec.cliBin != "" {
		if binPath, err := exec.LookPath(spec.cliBin); err == nil {
			switch spec.name {
			case "agy":
				return initGlobalViaAgy(binPath, kitPath, force, dryRun, stdout, stderr)
			case "omp":
				return initGlobalViaOmp(binPath, kitPath, force, dryRun, stdout, stderr)
			}
		}
	}

	resolvedDest := destDir
	if resolvedDest == "" {
		if global {
			home, err := os.UserHomeDir()
			if err != nil {
				return fmt.Errorf("cannot resolve home directory: %w", err)
			}
			resolvedDest = filepath.Join(home, spec.globalSubPath)
		} else {
			resolvedDest = filepath.Join(projectDir, spec.projectSubPath)
		}
	}

	return installBundle(spec, kitPath, resolvedDest, force, dryRun, stdout)
}

func initGlobalViaAgy(agyBin, kitPath string, force, dryRun bool, stdout, stderr io.Writer) error {
	installed := hostPluginInstalled(agyBin, "plugin", "list", "--json")
	if installed && !force {
		fmt.Fprintf(stdout, "[agy] Plugin %q is already installed (pass --force to reinstall)\n", pluginName)
		return nil
	}
	if dryRun {
		if installed {
			fmt.Fprintf(stdout, "[dry-run] %s plugin uninstall %s\n", agyBin, pluginName)
		}
		fmt.Fprintf(stdout, "[dry-run] %s plugin install %s\n", agyBin, kitPath)
		return nil
	}
	if installed {
		uninstall := exec.Command(agyBin, "plugin", "uninstall", pluginName)
		uninstall.Stdout = stdout
		uninstall.Stderr = stderr
		if err := uninstall.Run(); err != nil {
			return fmt.Errorf("agy plugin uninstall failed: %w", err)
		}
	}
	install := exec.Command(agyBin, "plugin", "install", kitPath)
	install.Stdout = stdout
	install.Stderr = stderr
	if err := install.Run(); err != nil {
		return fmt.Errorf("agy plugin install failed: %w", err)
	}
	return nil
}

func initGlobalViaOmp(ompBin, kitPath string, force, dryRun bool, stdout, stderr io.Writer) error {
	installed := hostPluginInstalled(ompBin, "plugin", "list", "--json")
	if installed && !force {
		fmt.Fprintf(stdout, "[omp] Plugin %q is already installed (pass --force to reinstall)\n", pluginName)
		return nil
	}
	args := []string{"plugin", "install", kitPath, "--scope", "user"}
	if force {
		args = append(args, "--force")
	}
	if dryRun {
		args = append(args, "--dry-run")
		fmt.Fprintf(stdout, "[dry-run] %s %s\n", ompBin, strings.Join(args, " "))
		return nil
	}
	cmd := exec.Command(ompBin, args...)
	cmd.Stdout = stdout
	cmd.Stderr = stderr
	if err := cmd.Run(); err != nil {
		return fmt.Errorf("omp plugin install failed: %w", err)
	}
	return nil
}

func hostPluginInstalled(bin string, args ...string) bool {
	out, err := exec.Command(bin, args...).Output()
	if err != nil {
		return false
	}
	return strings.Contains(string(out), `"`+pluginName+`"`)
}

func installBundle(spec targetSpec, kitPath, destDir string, force, dryRun bool, stdout io.Writer) error {
	absDest, err := filepath.Abs(destDir)
	if err != nil {
		return err
	}
	_, statErr := os.Lstat(absDest)
	exists := statErr == nil

	if exists && !force {
		fmt.Fprintf(stdout, "[%s] Destination %s already exists (pass --force to overwrite)\n", spec.name, absDest)
		return nil
	}
	if dryRun {
		if exists {
			fmt.Fprintf(stdout, "[dry-run] rm -rf %s\n", absDest)
		}
		entries := append([]string{}, spec.bundleEntries...)
		if spec.copyRulesAsRoot {
			entries = append(entries, "AGENTS.md")
		}
		fmt.Fprintf(stdout, "[dry-run] [%s] copy %s (%s) -> %s\n", spec.name, kitPath, strings.Join(entries, ", "), absDest)
		return nil
	}

	if exists {
		if err := os.RemoveAll(absDest); err != nil {
			return fmt.Errorf("failed to remove existing %s: %w", absDest, err)
		}
	}
	if err := os.MkdirAll(absDest, 0o755); err != nil {
		return fmt.Errorf("failed to create %s: %w", absDest, err)
	}

	var copied []string
	for _, entry := range spec.bundleEntries {
		src := filepath.Join(kitPath, entry)
		info, err := os.Stat(src)
		if err != nil {
			if os.IsNotExist(err) {
				continue
			}
			return err
		}
		dst := filepath.Join(absDest, entry)
		if info.IsDir() {
			if err := copyDirPreserveMode(src, dst); err != nil {
				return fmt.Errorf("failed to copy %s: %w", entry, err)
			}
		} else {
			if err := copyFilePreserveMode(src, dst, info.Mode().Perm()); err != nil {
				return fmt.Errorf("failed to copy %s: %w", entry, err)
			}
		}
		copied = append(copied, entry)
	}

	if spec.copyRulesAsRoot {
		ruleSrc := filepath.Join(kitPath, "rules", "AGENTS.md")
		if info, err := os.Stat(ruleSrc); err == nil {
			if err := copyFilePreserveMode(ruleSrc, filepath.Join(absDest, "AGENTS.md"), info.Mode().Perm()); err != nil {
				return fmt.Errorf("failed to copy rules/AGENTS.md: %w", err)
			}
			copied = append(copied, "AGENTS.md")
		}
	}

	fmt.Fprintf(stdout, "[%s] Installed %s plugin in %s\n", spec.name, pluginName, absDest)
	for _, item := range copied {
		fmt.Fprintf(stdout, "  + %s\n", item)
	}
	return nil
}

func copyFilePreserveMode(src, dst string, mode os.FileMode) error {
	in, err := os.Open(src)
	if err != nil {
		return err
	}
	defer in.Close()

	out, err := os.OpenFile(dst, os.O_CREATE|os.O_WRONLY|os.O_TRUNC, mode)
	if err != nil {
		return err
	}
	defer out.Close()

	if _, err := io.Copy(out, in); err != nil {
		return err
	}
	return out.Close()
}

func copyDirPreserveMode(src, dst string) error {
	return filepath.Walk(src, func(path string, info os.FileInfo, err error) error {
		if err != nil {
			return err
		}
		rel, err := filepath.Rel(src, path)
		if err != nil {
			return err
		}
		target := filepath.Join(dst, rel)
		if info.IsDir() {
			return os.MkdirAll(target, info.Mode().Perm())
		}
		if info.Mode()&os.ModeSymlink != 0 {
			linkTarget, err := os.Readlink(path)
			if err != nil {
				return err
			}
			_ = os.RemoveAll(target)
			return os.Symlink(linkTarget, target)
		}
		return copyFilePreserveMode(path, target, info.Mode().Perm())
	})
}
