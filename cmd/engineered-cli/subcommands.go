package main

import (
	"fmt"
	"io"
	"os"
	"path/filepath"
	"strings"
	"time"

	"engineered-skills/internal/config"
	"engineered-skills/internal/installer"
	"engineered-skills/internal/tui"
	"github.com/mattn/go-isatty"
)

func parseSubcommand(args []string) (subcmd string, isGlobal bool, globalTargets []string, kitPath string, installMode string, cmdArgs []string) {
	isKnownTarget := func(s string) bool {
		parts := strings.Split(s, ",")
		for _, p := range parts {
			raw := strings.ToLower(strings.TrimSpace(p))
			raw = strings.TrimPrefix(raw, ".")
			if raw != "claude" && raw != "omp" && raw != "agents" && raw != "all" {
				return false
			}
		}
		return len(parts) > 0
	}

	for i := 0; i < len(args); i++ {
		arg := args[i]
		if arg == "--global" || arg == "-g" {
			isGlobal = true
			if i+1 < len(args) && isKnownTarget(args[i+1]) {
				for _, t := range strings.Split(args[i+1], ",") {
					t = strings.TrimSpace(t)
					if t != "" {
						globalTargets = append(globalTargets, t)
					}
				}
				i++
			}
		} else if strings.HasPrefix(arg, "--global=") || strings.HasPrefix(arg, "-g=") {
			isGlobal = true
			val := strings.TrimPrefix(arg, "--global=")
			if strings.HasPrefix(arg, "-g=") {
				val = strings.TrimPrefix(arg, "-g=")
			}
			for _, t := range strings.Split(val, ",") {
				t = strings.TrimSpace(t)
				if t != "" {
					globalTargets = append(globalTargets, t)
				}
			}
		} else if arg == "--target" || arg == "--targets" || arg == "-t" {
			if i+1 < len(args) {
				for _, t := range strings.Split(args[i+1], ",") {
					t = strings.TrimSpace(t)
					if t != "" {
						globalTargets = append(globalTargets, t)
					}
				}
				i++
			}
		} else if strings.HasPrefix(arg, "--target=") || strings.HasPrefix(arg, "--targets=") || strings.HasPrefix(arg, "-t=") {
			val := strings.TrimPrefix(arg, "--target=")
			if strings.HasPrefix(arg, "--targets=") {
				val = strings.TrimPrefix(arg, "--targets=")
			} else if strings.HasPrefix(arg, "-t=") {
				val = strings.TrimPrefix(arg, "-t=")
			}
			for _, t := range strings.Split(val, ",") {
				t = strings.TrimSpace(t)
				if t != "" {
					globalTargets = append(globalTargets, t)
				}
			}
		} else if strings.HasPrefix(arg, "--kit-path=") {
			kitPath = strings.TrimPrefix(arg, "--kit-path=")
		} else if arg == "--kit-path" && i+1 < len(args) {
			kitPath = args[i+1]
			i++
		} else if arg == "-copy" || arg == "--copy" {
			installMode = "copy"
		} else if arg == "-symlink" || arg == "--symlink" || arg == "-link" || arg == "--link" {
			installMode = "symlink"
		} else if arg == "enable" || arg == "disable" || arg == "list" || arg == "status" || arg == "sync" || arg == "help" {
			subcmd = arg
		} else if !strings.HasPrefix(arg, "-") {
			cmdArgs = append(cmdArgs, arg)
		} else if arg == "-h" || arg == "--help" {
			cmdArgs = append(cmdArgs, arg)
		}
	}

	if isGlobal && len(globalTargets) == 0 && len(cmdArgs) > 0 && isKnownTarget(cmdArgs[0]) {
		for _, t := range strings.Split(cmdArgs[0], ",") {
			t = strings.TrimSpace(t)
			if t != "" {
				globalTargets = append(globalTargets, t)
			}
		}
		cmdArgs = cmdArgs[1:]
	}

	return
}

func printUsage(w io.Writer) {
	fmt.Fprintln(w, tui.CyanStyle.Render(tui.IconLogo+" ENGINEERED SKILLS")+" "+tui.BadgeStyle.Render("v"+version)+"  "+tui.GrayStyle.Render("Interactive Harness Customizer\n"))
	fmt.Fprintln(w, "Usage:")
	fmt.Fprintln(w, "  engineered-cli [flags]")
	fmt.Fprintln(w, "  engineered-cli enable [--global[=<target>]] [-t <target>] [--copy|--symlink] <skill1> [skill2...]")
	fmt.Fprintln(w, "  engineered-cli disable [--global[=<target>]] [-t <target>] <skill1> [skill2...]")
	fmt.Fprintln(w, "  engineered-cli sync [--global] [-t <target>] [--kit-path <path>]")
	fmt.Fprintln(w, "  engineered-cli status | list")
	fmt.Fprintln(w, "  engineered-cli docs-lint [--paths <p1,p2>] [dir]")
	fmt.Fprintln(w, "  engineered-cli init <agy|claude|cursor|omp|all> [--global|--project <dir>|--dest <dir>] [--force] [--dry-run]")
	fmt.Fprintln(w, "\nSubcommands:")
	fmt.Fprintln(w, "  init       Install or force-reinstall plugin adapter (agy, claude, cursor, omp, all)")
	fmt.Fprintln(w, "  enable     Symlink skill(s) into project or global harness")
	fmt.Fprintln(w, "  disable    Remove skill(s) from project or global harness")
	fmt.Fprintln(w, "  sync       Re-sync configured skills (copy or symlink) from kit repository")
	fmt.Fprintln(w, "  status     Show active global and project skills")
	fmt.Fprintln(w, "  docs-lint  Check templates and docs for compound 'and'/'&' labels or headings")
	fmt.Fprintln(w, "\nTarget Harnesses (--target / -t / --global=<target>):")
	fmt.Fprintln(w, "  claude     Claude Code (~/.claude/skills or .claude/skills)")
	fmt.Fprintln(w, "  omp        Oh My Pi (~/.omp/agent/skills or .omp/skills)")
	fmt.Fprintln(w, "  agents     Agent / Codex (~/.agents/skills or .agents/skills)")
	fmt.Fprintln(w, "  all        All harnesses")
	fmt.Fprintln(w, "\nPreset Profiles (--profile):")
	fmt.Fprintln(w, "  core       ask-skills, skill-router, git-flow, diagnosing-bugs, tdd")
	fmt.Fprintln(w, "  plan       grill-with-docs, architect, to-spec, to-tickets")
	fmt.Fprintln(w, "  build      implement, architect, no-comments")
	fmt.Fprintln(w, "  verify     create-verification-skill, maintain-verification-skill, qa-audit, benchmark-checklist")
	fmt.Fprintln(w, "  frontend   core + dashboard-ui, typescript-best-practices")
	fmt.Fprintln(w, "  writing    writing-for-agents, writing-flashcards, writing-atomic-notes, unslop")
	fmt.Fprintln(w, "  full       all available skills in repository")
	fmt.Fprintln(w, "\nExamples:")
	fmt.Fprintln(w, "  engineered-cli --global --target claude --profile core --yes  (Install core profile to Claude)")
	fmt.Fprintln(w, "  engineered-cli enable --global claude grill-me               (Enable skill for Claude globally)")
	fmt.Fprintln(w, "  engineered-cli enable --global omp grill-me                  (Enable skill for OMP globally)")
	fmt.Fprintln(w, "  engineered-cli enable --global all grill-me                  (Enable skill for all globally)")
	fmt.Fprintln(w, "  engineered-cli enable dashboard-ui            (Enable skill in current repo)")
	fmt.Fprintln(w, "  engineered-cli disable dashboard-ui           (Disable skill in current repo)")
	fmt.Fprintln(w, "  engineered-cli status                         (Check current active skills)")
}

func handleSubcommand(subcmd string, isGlobal bool, globalTargets []string, kitPathOpt string, installMode string, cmdArgs []string, stdout, stderr io.Writer) (bool, error) {
	kitRepoPath := config.ResolveKitRepoPath(kitPathOpt, isGlobal)
	switch subcmd {
	case "help":
		printUsage(stdout)
		return true, nil

	case "enable":
		for _, a := range cmdArgs {
			if a == "-h" || a == "--help" {
				fmt.Fprintf(stdout, "%s\n\n", tui.CyanStyle.Render("Usage: engineered-cli enable [--global[=<target>]] [-t <target>] <skill1> [skill2...]"))
				fmt.Fprintln(stdout, "Symlink one or more skills into your project or global user harness.")
				fmt.Fprintln(stdout, "Global targets: claude, omp, agents, all")
				fmt.Fprintf(stdout, "Dependencies are automatically resolved (e.g. 'implement' auto-enables 'tdd', 'code-review', 'git-flow').\n\n")
				fmt.Fprintln(stdout, "Examples:")
				fmt.Fprintln(stdout, "  engineered-cli enable dashboard-ui")
				fmt.Fprintln(stdout, "  engineered-cli enable --global claude grill-me")
				fmt.Fprintln(stdout, "  engineered-cli enable --global omp grill-me")
				fmt.Fprintln(stdout, "  engineered-cli enable --global all grill-me")
				return true, nil
			}
		}
		if len(cmdArgs) == 0 {
			return true, fmt.Errorf("usage: engineered-cli enable [--global[=<target>]] [-t <target>] <skill1> [skill2...]")
		}
		if isGlobal && len(globalTargets) == 0 {
			isTTY := isatty.IsTerminal(os.Stdin.Fd()) || isatty.IsCygwinTerminal(os.Stdin.Fd())
			if isTTY {
				items := []tui.CheckboxItem{
					{Name: "claude", Description: "Claude Code harness (~/.claude/skills)", Selected: false},
					{Name: "omp", Description: "Oh My Pi harness (~/.omp/agent/skills)", Selected: false},
					{Name: "agents", Description: "Agent / Codex compatibility layer (~/.agents/skills)", Selected: false},
				}
				selected, quitting, err := tui.RunCheckbox("Select Global Target Harness(es)", items)
				if err != nil {
					return true, fmt.Errorf("TUI error: %w", err)
				}
				if quitting || len(selected) == 0 {
					return true, fmt.Errorf("cancelled: no global target harness selected")
				}
				globalTargets = selected
			} else {
				return true, fmt.Errorf("--global requires specifying target harness: claude, omp, agents, or all (e.g. --global=claude, -t claude, or --global all)")
			}
		}
		if len(cmdArgs) == 0 {
			return true, fmt.Errorf("usage: engineered-cli enable [--global|-g] <skill1> [skill2...]")
		}
		var skillList []string
		for _, a := range cmdArgs {
			parts := strings.Split(a, ",")
			for _, p := range parts {
				p = strings.TrimSpace(p)
				if p != "" {
					skillList = append(skillList, p)
				}
			}
		}
		enabled, err := installer.EnableSkillsWithMode(kitRepoPath, skillList, isGlobal, globalTargets, installMode)
		if err != nil {
			return true, fmt.Errorf("error enabling skills: %w", err)
		}
		scopeDesc := "project"
		if isGlobal {
			normalized, _ := config.NormalizeGlobalTargets(globalTargets)
			scopeDesc = fmt.Sprintf("global (%s)", strings.Join(normalized, ", "))
		} else if len(globalTargets) > 0 {
			normalized, _ := config.NormalizeGlobalTargets(globalTargets)
			scopeDesc = fmt.Sprintf("project (%s)", strings.Join(normalized, ", "))
		} else {
			cfg := config.LoadConfigWithScope(false)
			if cfg != nil && len(cfg.Targets) > 0 {
				scopeDesc = fmt.Sprintf("project (%s)", strings.Join(cfg.Targets, ", "))
			}
		}
		fmt.Fprintln(stdout, tui.GreenStyle.Render(fmt.Sprintf("%s Successfully enabled %d skill(s) in %s:", tui.IconCheck, len(enabled), scopeDesc)))
		for _, s := range enabled {
			fmt.Fprintf(stdout, "  • %s\n", s)
		}
		return true, nil

	case "disable":
		for _, a := range cmdArgs {
			if a == "-h" || a == "--help" {
				fmt.Fprintf(stdout, "%s\n\n", tui.CyanStyle.Render("Usage: engineered-cli disable [--global[=<target>]] [-t <target>] <skill1> [skill2...]"))
				fmt.Fprintf(stdout, "Unlink one or more skills from your project or global user harness.\n\n")
				fmt.Fprintln(stdout, "Examples:")
				fmt.Fprintln(stdout, "  engineered-cli disable dashboard-ui")
				fmt.Fprintln(stdout, "  engineered-cli disable --global claude dashboard-ui")
				return true, nil
			}
		}
		if len(cmdArgs) == 0 {
			return true, fmt.Errorf("usage: engineered-cli disable [--global[=<target>]] [-t <target>] <skill1> [skill2...]")
		}
		var skillList []string
		for _, a := range cmdArgs {
			parts := strings.Split(a, ",")
			for _, p := range parts {
				p = strings.TrimSpace(p)
				if p != "" {
					skillList = append(skillList, p)
				}
			}
		}
		disabled, err := installer.DisableSkills(skillList, isGlobal, globalTargets)
		if err != nil {
			return true, fmt.Errorf("error disabling skills: %w", err)
		}
		scopeDesc := "project"
		if isGlobal {
			if len(globalTargets) > 0 {
				normalized, _ := config.NormalizeGlobalTargets(globalTargets)
				scopeDesc = fmt.Sprintf("global (%s)", strings.Join(normalized, ", "))
			} else {
				scopeDesc = "global (all harnesses)"
			}
		} else if len(globalTargets) > 0 {
			normalized, _ := config.NormalizeGlobalTargets(globalTargets)
			scopeDesc = fmt.Sprintf("project (%s)", strings.Join(normalized, ", "))
		} else {
			cfg := config.LoadConfigWithScope(false)
			if cfg != nil && len(cfg.Targets) > 0 {
				scopeDesc = fmt.Sprintf("project (%s)", strings.Join(cfg.Targets, ", "))
			}
		}
		fmt.Fprintln(stdout, tui.YellowStyle.Render(fmt.Sprintf("%s Disabled %d skill(s) in %s scope:", tui.IconWarn, len(disabled), scopeDesc)))
		for _, s := range disabled {
			fmt.Fprintf(stdout, "  • %s\n", s)
		}
		return true, nil

	case "list", "status":
		printStatus(kitRepoPath, isGlobal, stdout)
		return true, nil

	case "sync":
		for _, a := range cmdArgs {
			if a == "-h" || a == "--help" {
				fmt.Fprintf(stdout, "%s\n\n", tui.CyanStyle.Render("Usage: engineered-cli sync [--global] [-t <target>] [--kit-path <path>]"))
				fmt.Fprintln(stdout, "Re-sync configured skills from the kit repository using the saved installMode (copy or symlink).")
				fmt.Fprintln(stdout, "Also resolves any newly added skill dependencies automatically.")
				return true, nil
			}
		}
		return true, runSync(isGlobal, globalTargets, kitPathOpt, kitRepoPath, stdout)
	}
	return false, nil
}

func runSync(isGlobal bool, globalTargets []string, kitPathOpt, resolvedKitPath string, stdout io.Writer) error {
	cfg := config.LoadConfigWithScope(isGlobal)
	if cfg == nil {
		if !isGlobal {
			return fmt.Errorf("no %s found in current directory (run engineered-cli first)", config.ConfigPath)
		}
		return syncGlobalWithoutConfig(globalTargets, resolvedKitPath, stdout)
	}

	if kitPathOpt != "" {
		cfg.KitRepoPath = kitPathOpt
	} else if cfg.KitRepoPath == "" {
		cfg.KitRepoPath = resolvedKitPath
	}

	if len(globalTargets) > 0 {
		cfg.Targets = globalTargets
		if cfg.InstallMode == "symlink" {
			cfg.SymlinkTargets = globalTargets
		}
	}

	cfg.Skills.Include = config.ResolveDependencies(cfg.Skills.Include)
	cfg.UpdatedAt = time.Now().Format(time.RFC3339)

	if cfg.InstallMode == "symlink" {
		installer.ApplySymlinkMode(cfg)
	} else {
		installer.ApplyCopyMode(cfg)
	}

	if err := config.SaveConfig(cfg); err != nil {
		return fmt.Errorf("failed to save config: %w", err)
	}
	fmt.Fprintln(stdout, tui.GreenStyle.Render(fmt.Sprintf("%s Synced %d skill(s) (%s mode).", tui.IconCheck, len(cfg.Skills.Include), cfg.InstallMode)))
	return nil
}

func syncGlobalWithoutConfig(globalTargets []string, kitRepoPath string, stdout io.Writer) error {
	targets := globalTargets
	if len(targets) == 0 {
		targets = []string{"all"}
	}
	targetDirs, normalized, err := config.ResolveTargetDirs(targets, true)
	if err != nil {
		return err
	}

	known := make(map[string]bool)
	for _, s := range config.DiscoverSkills(kitRepoPath) {
		known[s.Name] = true
	}

	total := 0
	for i, dir := range targetDirs {
		entries, err := os.ReadDir(dir)
		if err != nil {
			continue
		}
		for _, entry := range entries {
			name := entry.Name()
			if !known[name] {
				continue
			}
			srcPath := filepath.Join(kitRepoPath, config.SkillSourcePath(kitRepoPath, name))
			destPath := filepath.Join(dir, name)
			info, err := os.Lstat(destPath)
			if err != nil {
				continue
			}
			if info.Mode()&os.ModeSymlink != 0 {
				_ = os.Remove(destPath)
				if err := os.Symlink(srcPath, destPath); err != nil {
					return err
				}
			} else if info.IsDir() {
				_ = os.RemoveAll(destPath)
				if err := installer.CopyDir(srcPath, destPath); err != nil {
					return err
				}
			}
			total++
			fmt.Fprintf(stdout, "  • %s (%s)\n", name, normalized[i])
		}
	}
	if total == 0 {
		fmt.Fprintln(stdout, tui.YellowStyle.Render("No matching global skills found to sync."))
		return nil
	}
	fmt.Fprintln(stdout, tui.GreenStyle.Render(fmt.Sprintf("%s Synced %d global skill installation(s).", tui.IconCheck, total)))
	return nil
}

func printStatus(kitRepoPath string, isGlobal bool, w io.Writer) {
	fmt.Fprintln(w, tui.CyanStyle.Render(tui.IconLogo+" ENGINEERED SKILLS STATUS\n"))
	fmt.Fprintf(w, "Kit Repository: %s\n\n", kitRepoPath)

	globalCfg := config.LoadConfigWithScope(true)
	targetsStr := "claude, omp, agents"
	if globalCfg != nil && len(globalCfg.Targets) > 0 {
		targetsStr = strings.Join(globalCfg.Targets, ", ")
	}
	fmt.Fprintln(w, tui.CyanStyle.Render(fmt.Sprintf("Global Skills (%s):", targetsStr)))
	if globalCfg != nil && len(globalCfg.Skills.Include) > 0 {
		for _, s := range globalCfg.Skills.Include {
			fmt.Fprintf(w, "  • %s\n", s)
		}
	} else {
		fmt.Fprintln(w, "  (no active global skills configured)")
	}

	projectCfg := config.LoadConfigWithScope(false)
	targetLabel := ".claude, .agents, .omp"
	if projectCfg != nil && len(projectCfg.Targets) > 0 {
		targetLabel = strings.Join(projectCfg.Targets, ", ")
	}
	fmt.Fprintln(w, tui.CyanStyle.Render(fmt.Sprintf("\nProject Skills (%s):", targetLabel)))
	if projectCfg != nil && len(projectCfg.Skills.Include) > 0 {
		for _, s := range projectCfg.Skills.Include {
			fmt.Fprintf(w, "  • %s\n", s)
		}
	} else {
		fmt.Fprintln(w, "  (no active project skills configured in this directory)")
	}

	fmt.Fprintln(w, tui.CyanStyle.Render("\nPreset Profiles:"))
	fmt.Fprintln(w, "  • core:     ask-skills, git-flow, diagnosing-bugs, tdd")
	fmt.Fprintln(w, "  • plan:     grill-with-docs, architect, to-spec, to-tickets")
	fmt.Fprintln(w, "  • build:    implement, architect, no-comments")
	fmt.Fprintln(w, "  • verify:   create-verification-skill, maintain-verification-skill, qa-audit, benchmark-checklist")
	fmt.Fprintln(w, "  • frontend: core + dashboard-ui, typescript-best-practices")
	fmt.Fprintln(w, "  • writing:  writing-for-agents, writing-flashcards, writing-atomic-notes, unslop")
	fmt.Fprintln(w, "  • full:     all available skills in repository")
}
