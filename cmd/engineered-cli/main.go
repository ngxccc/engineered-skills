package main

import (
	"bufio"
	"errors"
	"flag"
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

var version = "dev"

func main() {
	if err := run(os.Args[1:], os.Stdout, os.Stderr); err != nil {
		fmt.Fprintln(os.Stderr, tui.RedStyle.Render(fmt.Sprintf("%s %v", tui.IconError, err)))
		os.Exit(1)
	}
}

func run(args []string, stdout, stderr io.Writer) error {
	if len(args) > 0 && args[0] == "docs-lint" {
		return runDocsLint(args[1:], stdout, stderr)
	}
	if len(args) > 0 && args[0] == "init" {
		return runInit(args[1:], stdout, stderr)
	}
	if len(args) > 0 {
		subcmd, isGlobal, globalTargets, kitPath, installMode, cmdArgs := parseSubcommand(args)
		if subcmd != "" {
			handled, err := handleSubcommand(subcmd, isGlobal, globalTargets, kitPath, installMode, cmdArgs, stdout, stderr)
			if handled {
				return err
			}
		}
	}

	fs := flag.NewFlagSet("engineered-cli", flag.ContinueOnError)
	fs.SetOutput(stderr)
	fs.Usage = func() {
		printUsage(stdout)
		fmt.Fprintln(stdout, "\nFlags:")
		fs.SetOutput(stdout)
		fs.PrintDefaults()
	}

	showVersion := fs.Bool("version", false, "Show CLI version")
	fs.BoolVar(showVersion, "v", false, "Show CLI version")
	dryRun := fs.Bool("dry-run", false, "Run without writing to disk")
	nonInteractive := fs.Bool("yes", false, "Accept defaults without prompting")
	fs.BoolVar(nonInteractive, "y", false, "Accept defaults without prompting")
	symlinkModeFlag := fs.Bool("link", false, "Use Dev Symlink Mode")
	fs.BoolVar(symlinkModeFlag, "symlink", false, "Use Dev Symlink Mode")
	copyModeFlag := fs.Bool("copy", false, "Use Copy Mode (physical directories instead of symlinks)")
	globalFlag := fs.Bool("global", false, "Install to global user harness directories (~/.claude, ~/.omp, ~/.agents)")
	fs.BoolVar(globalFlag, "g", false, "Install to global user harness directories")
	profileOpt := fs.String("profile", "", "Preset skill bundle: core, plan, build, verify, frontend, writing, full")
	fs.StringVar(profileOpt, "p", "", "Preset skill bundle: core, plan, build, verify, frontend, writing, full")
	kitPathOpt := fs.String("kit-path", "", "Local kit repository path")
	targetsOpt := fs.String("targets", "", "Comma-separated target layers")
	targetOpt := fs.String("target", "", "Global target harness: claude, omp, agents, all")
	fs.StringVar(targetOpt, "t", "", "Global target harness: claude, omp, agents, all")
	skillsOpt := fs.String("skills", "", "Comma-separated skills")
	symlinkScopeOpt := fs.String("symlink-scope", "bulk", "Symlink scope")

	if err := fs.Parse(args); err != nil {
		if errors.Is(err, flag.ErrHelp) {
			return nil
		}
		return err
	}

	if *showVersion {
		fmt.Fprintf(stdout, "engineered-cli v%s\n", strings.TrimPrefix(version, "v"))
		return nil
	}
	fmt.Fprintln(stdout, tui.CyanStyle.Render(tui.IconLogo+" ENGINEERED SKILLS")+" "+tui.BadgeStyle.Render("v"+version)+"  "+tui.GrayStyle.Render("Interactive Harness Customizer\n"))

	existingCfg := config.LoadConfigWithScope(*globalFlag)

	installMode := "copy"
	if *copyModeFlag {
		installMode = "copy"
	} else if *symlinkModeFlag {
		installMode = "symlink"
	} else if existingCfg != nil && existingCfg.InstallMode != "" {
		installMode = existingCfg.InstallMode
	} else if *globalFlag {
		installMode = "symlink"
	}

	kitRepoPath := config.ResolveKitRepoPath(*kitPathOpt, *globalFlag)

	discoveredSkills := config.DiscoverSkills(kitRepoPath)

	existingSkillsMap := make(map[string]bool)
	if existingCfg != nil && len(existingCfg.Skills.Include) > 0 {
		for _, s := range existingCfg.Skills.Include {
			existingSkillsMap[s] = true
		}
	}

	selectedTargets := []string{}
	if *targetOpt != "" {
		selectedTargets = strings.Split(*targetOpt, ",")
	} else if *targetsOpt != "" {
		selectedTargets = strings.Split(*targetsOpt, ",")
	} else if existingCfg != nil && len(existingCfg.Targets) > 0 {
		selectedTargets = existingCfg.Targets
	} else if !*globalFlag {
		for _, t := range config.DefaultTargetLayers {
			selectedTargets = append(selectedTargets, t.Name)
		}
	}

	isTTY := isatty.IsTerminal(os.Stdin.Fd()) || isatty.IsCygwinTerminal(os.Stdin.Fd())
	if *globalFlag {
		if len(selectedTargets) == 0 {
			if isTTY && !*nonInteractive {
				items := []tui.CheckboxItem{
					{Name: "claude", Description: "Claude Code harness (~/.claude/skills)", Selected: false},
					{Name: "omp", Description: "Oh My Pi harness (~/.omp/agent/skills)", Selected: false},
					{Name: "agents", Description: "Agent / Codex compatibility layer (~/.agents/skills)", Selected: false},
				}
				selected, quitting, err := tui.RunCheckbox("Select Global Target Harness(es)", items)
				if err != nil {
					return fmt.Errorf("TUI error: %w", err)
				}
				if quitting || len(selected) == 0 {
					return fmt.Errorf("cancelled: no global target harness selected")
				}
				selectedTargets = selected
			} else {
				return fmt.Errorf("--global requires specifying target harness: claude, omp, agents, or all (e.g. -t claude, --target=omp, or --targets=all)")
			}
		}
		normalized, err := config.NormalizeGlobalTargets(selectedTargets)
		if err != nil {
			return err
		}
		selectedTargets = normalized
	}

	selectedSkills := []string{}
	if *profileOpt != "" {
		pSkills, ok := config.GetProfileSkills(*profileOpt, discoveredSkills)
		if !ok {
			return fmt.Errorf("unknown profile '%s'. Available profiles: core, plan, build, verify, frontend, writing, full", *profileOpt)
		}
		selectedSkills = pSkills
	}

	if *skillsOpt != "" {
		explicitSkills := strings.Split(*skillsOpt, ",")
		if *profileOpt != "" {
			selectedSkills = append(selectedSkills, explicitSkills...)
		} else {
			selectedSkills = explicitSkills
		}
	} else if *profileOpt == "" {
		if existingCfg != nil && len(existingCfg.Skills.Include) > 0 {
			selectedSkills = existingCfg.Skills.Include
		} else {
			for _, s := range discoveredSkills {
				selectedSkills = append(selectedSkills, s.Name)
			}
		}
	}

	if !*nonInteractive && isTTY && *skillsOpt == "" && *profileOpt == "" {
		if !*symlinkModeFlag {
			selectedMode, quitting, err := tui.RunModeSelect(
				[]string{"Copy Mode (Default)", "Dev Symlink Mode"},
				[]string{"Copy files directly into target project", "Create symlinks pointing to local kit repo"},
			)
			if err != nil {
				return fmt.Errorf("TUI error: %w", err)
			}
			if quitting {
				return nil
			}
			if selectedMode == "Dev Symlink Mode" {
				installMode = "symlink"
			} else {
				installMode = "copy"
			}
		}

		if installMode == "symlink" && *kitPathOpt == "" {
			reader := bufio.NewReader(os.Stdin)
			fmt.Printf("Enter local Kit repository path [%s]: ", kitRepoPath)
			ans, _ := reader.ReadString('\n')
			ans = strings.TrimSpace(ans)
			if ans != "" {
				kitRepoPath = ans
				discoveredSkills = config.DiscoverSkills(kitRepoPath)
			}
		}

		if *targetsOpt == "" {
			existingTargetsMap := make(map[string]bool)
			if existingCfg != nil {
				targetsList := existingCfg.Targets
				if len(targetsList) == 0 && len(existingCfg.SymlinkTargets) > 0 {
					targetsList = existingCfg.SymlinkTargets
				}
				for _, t := range targetsList {
					existingTargetsMap[t] = true
				}
			}

			anyDetected := false
			items := make([]tui.CheckboxItem, len(config.DefaultTargetLayers))
			for i, t := range config.DefaultTargetLayers {
				isSelected := false
				if existingCfg != nil && len(existingTargetsMap) > 0 {
					isSelected = existingTargetsMap[t.Name]
				} else {
					if _, err := os.Lstat(t.Name); err == nil {
						isSelected = true
						anyDetected = true
					}
				}
				items[i] = tui.CheckboxItem{Name: t.Name, Description: t.Description, Selected: isSelected}
			}

			if existingCfg == nil && !anyDetected {
				for i, t := range config.DefaultTargetLayers {
					if t.Name == ".claude" {
						items[i].Selected = true
						break
					}
				}
			}
			title := "Select Target Layers to Copy"
			if installMode == "symlink" {
				title = "Select Target Layers to Symlink"
			}
			selected, quitting, err := tui.RunCheckbox(title, items)
			if err != nil {
				return fmt.Errorf("TUI error: %w", err)
			}
			if quitting {
				return nil
			}
			selectedTargets = selected
		}
		if *skillsOpt == "" {
			grouped := make(map[string][]config.SkillInfo)
			for _, s := range discoveredSkills {
				grp := config.SkillTreeGroup(s.Name)
				grouped[grp] = append(grouped[grp], s)
			}

			expandDefault := len(discoveredSkills) <= 15
			var groups []tui.TreeGroup
			for _, grp := range config.SkillTreeGroupOrder {
				skillsInGrp := grouped[grp]
				if len(skillsInGrp) == 0 {
					continue
				}
				treeSkills := make([]tui.TreeSkill, len(skillsInGrp))
				for i, s := range skillsInGrp {
					isSelected := true
					if len(existingSkillsMap) > 0 {
						isSelected = existingSkillsMap[s.Name]
					}
					treeSkills[i] = tui.TreeSkill{
						Name:        s.Name,
						Description: s.SourcePath,
						Selected:    isSelected,
					}
				}
				groups = append(groups, tui.TreeGroup{
					Name:     grp,
					Expanded: expandDefault,
					Skills:   treeSkills,
				})
			}

			title := "Select Skills to Copy"
			if installMode == "symlink" {
				title = "Select Skills to Symlink"
			}

			sel, quitting, err := tui.RunSkillTree(title, groups)
			if err != nil {
				return fmt.Errorf("TUI error: %w", err)
			}
			if quitting {
				return nil
			}
			selectedSkills = sel
		}
	}
	selectedSkills = config.ResolveDependencies(selectedSkills)

	absKitPath, _ := filepath.Abs(kitRepoPath)

	symlinkTargets := []string{}
	if installMode == "symlink" {
		symlinkTargets = selectedTargets
	}

	finalCfg := config.Config{
		Version:        "1.0.0",
		UpdatedAt:      time.Now().Format(time.RFC3339),
		InstallMode:    installMode,
		SymlinkScope:   *symlinkScopeOpt,
		KitRepoPath:    absKitPath,
		IsGlobal:       *globalFlag,
		Profile:        *profileOpt,
		Targets:        selectedTargets,
		SymlinkTargets: symlinkTargets,
		Skills: config.SkillsConfig{
			Mode:    "select",
			Include: selectedSkills,
			Exclude: []string{},
		},
		Options: config.OptionsConfig{
			PreserveUserContent:          true,
			RefuseOverwriteNonSymlinkDir: true,
		},
	}

	fmt.Fprintln(stdout, tui.CyanStyle.Render("\n--- Configuration Summary ---"))
	scopeStr := "Project"
	if finalCfg.IsGlobal {
		scopeStr = fmt.Sprintf("Global (%s)", strings.Join(finalCfg.Targets, ", "))
	}
	fmt.Fprintf(stdout, "Scope: %s\n", scopeStr)
	fmt.Fprintf(stdout, "Mode: %s\n", strings.ToUpper(finalCfg.InstallMode))
	if finalCfg.Profile != "" {
		fmt.Fprintf(stdout, "Profile: %s\n", finalCfg.Profile)
	}
	if finalCfg.InstallMode == "symlink" {
		fmt.Fprintf(stdout, "Kit Repository Path: %s\n", finalCfg.KitRepoPath)
	}
	fmt.Fprintf(stdout, "Target Layers (%d): %s\n", len(finalCfg.Targets), strings.Join(finalCfg.Targets, ", "))
	fmt.Fprintf(stdout, "Included Skills (%d): %s\n", len(finalCfg.Skills.Include), strings.Join(finalCfg.Skills.Include, ", "))
	fmt.Fprintln(stdout, tui.CyanStyle.Render("-----------------------------"))

	if *dryRun {
		fmt.Fprintln(stdout, tui.YellowStyle.Render("[DRY RUN] Configuration computed successfully. No disk writes performed."))
		return nil
	}

	if installMode == "symlink" {
		installer.ApplySymlinkMode(&finalCfg)
	} else {
		installer.ApplyCopyMode(&finalCfg)
	}

	if err := config.SaveConfig(&finalCfg); err != nil {
		return fmt.Errorf("error saving config: %w", err)
	}
	fmt.Fprintln(stdout, tui.GreenStyle.Render(fmt.Sprintf("%s Saved configuration to %s", tui.IconCheck, config.GetConfigPath(*globalFlag))))
	fmt.Fprintln(stdout, tui.GreenStyle.Render(fmt.Sprintf("\n%s Harness Customization Complete!", tui.IconCheck)))
	return nil
}
