package main

import (
	"errors"
	"flag"
	"fmt"
	"io"
	"strings"

	"engineered-skills/internal/docslint"
)

func runDocsLint(args []string, stdout, stderr io.Writer) error {
	fs := flag.NewFlagSet("docs-lint", flag.ContinueOnError)
	fs.SetOutput(stderr)
	pathsFlag := fs.String("paths", "", "Comma-separated repo-relative files or directories to lint")
	fs.Usage = func() {
		fmt.Fprintln(stdout, "Usage: engineered-cli docs-lint [--paths <p1,p2>] [dir]")
		fmt.Fprintln(stdout, "Check GitHub templates, workflows, and engineering standards for compound 'and'/'&' labels or headings.")
		fmt.Fprintln(stdout, "\nFlags:")
		fs.SetOutput(stdout)
		fs.PrintDefaults()
	}

	if err := fs.Parse(args); err != nil {
		if errors.Is(err, flag.ErrHelp) {
			return nil
		}
		return err
	}

	rootDir := "."
	if fs.NArg() > 0 {
		rootDir = fs.Arg(0)
	}

	var paths []string
	if strings.TrimSpace(*pathsFlag) != "" {
		for _, p := range strings.Split(*pathsFlag, ",") {
			if p = strings.TrimSpace(p); p != "" {
				paths = append(paths, p)
			}
		}
	}

	violations, err := docslint.LintRoot(rootDir, paths)
	if err != nil {
		return err
	}
	if len(violations) > 0 {
		for _, v := range violations {
			fmt.Fprintf(stderr, "%s:%d: compound %s uses 'and'/'&' (%s) — split into separate items or use a single term\n",
				v.File, v.Line, v.Kind, v.Text)
		}
		return fmt.Errorf("docs-lint found %d violation(s)", len(violations))
	}

	fmt.Fprintln(stdout, "docs-lint: ok")
	return nil
}
