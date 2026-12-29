package docslint

import (
	"bufio"
	"io/fs"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strings"
)

// DefaultPaths are the repo-relative files and directories scanned when no paths are specified.
var DefaultPaths = []string{
	".github",
	"docs/standards",
	"AGENTS.md",
	"CLAUDE.md",
	"GLOSSARY.md",
}

var (
	reCompound   = regexp.MustCompile(`(?i)(?:^|\s)(?:&|and)(?:\s|$)`)
	reInlineCode = regexp.MustCompile("`[^`]*`")
	reYAMLKeyVal = regexp.MustCompile(`^\s*(?:-\s*)?(label|name):\s*(.+?)\s*$`)
	reMDHeading  = regexp.MustCompile(`^\s*#{1,6}\s+(.+?)\s*$`)
	reBoldLabel  = regexp.MustCompile(`^\s*-\s+\*\*([^*]+)\*\*`)
	rePromptKey  = regexp.MustCompile(`^\s*-\s+([^:]+):`)
)

var yamlStructuralKeys = map[string]bool{
	"label": true,
	"name":  true,
	"type":  true,
	"id":    true,
	"uses":  true,
	"run":   true,
	"with":  true,
	"env":   true,
}

var skipDirs = map[string]bool{
	".git":         true,
	"node_modules": true,
	"vendor":       true,
	"dist":         true,
	"bin":          true,
	"target":       true,
	".next":        true,
	".worktrees":   true,
	".turbo":       true,
	".cache":       true,
	"build":        true,
	"coverage":     true,
}

// Violation represents a compound heading, label, or template field joined with 'and' or '&'.
type Violation struct {
	File string
	Line int
	Kind string
	Text string
}

// HasCompoundJoiner reports whether text contains a standalone '&' or 'and' outside inline code spans.
func HasCompoundJoiner(s string) bool {
	cleaned := reInlineCode.ReplaceAllString(s, "")
	cleaned = strings.Trim(strings.TrimSpace(cleaned), `"'`)
	return reCompound.MatchString(cleaned)
}

// CheckContent inspects a single YAML or Markdown file's content for compound labels and headings.
func CheckContent(relPath, content string) []Violation {
	ext := strings.ToLower(filepath.Ext(relPath))
	isYAML := ext == ".yml" || ext == ".yaml"
	isMD := ext == ".md"
	if !isYAML && !isMD {
		return nil
	}

	var out []Violation
	inFence := false
	scanner := bufio.NewScanner(strings.NewReader(content))
	lineNum := 0
	for scanner.Scan() {
		lineNum++
		line := scanner.Text()
		trimmed := strings.TrimSpace(line)

		if strings.HasPrefix(trimmed, "```") {
			inFence = !inFence
			continue
		}
		if inFence {
			continue
		}

		if isYAML {
			if m := reYAMLKeyVal.FindStringSubmatch(line); m != nil {
				if HasCompoundJoiner(m[2]) {
					out = append(out, Violation{
						File: relPath,
						Line: lineNum,
						Kind: "yaml " + m[1],
						Text: strings.TrimSpace(m[2]),
					})
				}
				continue
			}
			if m := reMDHeading.FindStringSubmatch(line); m != nil {
				if HasCompoundJoiner(m[1]) {
					out = append(out, Violation{
						File: relPath,
						Line: lineNum,
						Kind: "template heading",
						Text: strings.TrimSpace(m[1]),
					})
				}
				continue
			}
			if m := rePromptKey.FindStringSubmatch(line); m != nil {
				key := strings.TrimSpace(m[1])
				firstToken := ""
				if fields := strings.Fields(key); len(fields) > 0 {
					firstToken = strings.ToLower(fields[0])
				}
				if !yamlStructuralKeys[firstToken] && HasCompoundJoiner(key) {
					out = append(out, Violation{
						File: relPath,
						Line: lineNum,
						Kind: "template field",
						Text: key,
					})
				}
			}
			continue
		}

		if m := reMDHeading.FindStringSubmatch(line); m != nil {
			if HasCompoundJoiner(m[1]) {
				out = append(out, Violation{
					File: relPath,
					Line: lineNum,
					Kind: "markdown heading",
					Text: strings.TrimSpace(m[1]),
				})
			}
			continue
		}
		if m := reBoldLabel.FindStringSubmatch(line); m != nil {
			if HasCompoundJoiner(m[1]) {
				out = append(out, Violation{
					File: relPath,
					Line: lineNum,
					Kind: "markdown label",
					Text: strings.TrimSpace(m[1]),
				})
			}
		}
	}
	return out
}

// LintRoot walks paths under rootDir and returns all detected violations.
func LintRoot(rootDir string, paths []string) ([]Violation, error) {
	if rootDir == "" {
		rootDir = "."
	}
	if len(paths) == 0 {
		paths = DefaultPaths
	}
	absRoot, err := filepath.Abs(rootDir)
	if err != nil {
		return nil, err
	}

	var files []string
	for _, rel := range paths {
		rel = strings.TrimSpace(rel)
		if rel == "" {
			continue
		}
		target := filepath.Join(absRoot, rel)
		info, err := os.Stat(target)
		if err != nil {
			if os.IsNotExist(err) {
				continue
			}
			return nil, err
		}
		if !info.IsDir() {
			files = append(files, target)
			continue
		}
		err = filepath.WalkDir(target, func(p string, d fs.DirEntry, werr error) error {
			if werr != nil {
				return werr
			}
			if d.IsDir() {
				if p != target && skipDirs[d.Name()] {
					return filepath.SkipDir
				}
				return nil
			}
			ext := strings.ToLower(filepath.Ext(p))
			if ext == ".yml" || ext == ".yaml" || ext == ".md" {
				files = append(files, p)
			}
			return nil
		})
		if err != nil {
			return nil, err
		}
	}
	sort.Strings(files)

	var all []Violation
	for _, f := range files {
		data, err := os.ReadFile(f)
		if err != nil {
			return nil, err
		}
		rel, err := filepath.Rel(absRoot, f)
		if err != nil {
			rel = f
		}
		all = append(all, CheckContent(filepath.ToSlash(rel), string(data))...)
	}
	return all, nil
}
