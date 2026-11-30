package tui

import (
	"strings"
	"testing"

	tea "github.com/charmbracelet/bubbletea"
)

func keyMsg(k string) tea.KeyMsg {
	switch k {
	case "up":
		return tea.KeyMsg{Type: tea.KeyUp}
	case "down":
		return tea.KeyMsg{Type: tea.KeyDown}
	case "left":
		return tea.KeyMsg{Type: tea.KeyLeft}
	case "right":
		return tea.KeyMsg{Type: tea.KeyRight}
	case "tab":
		return tea.KeyMsg{Type: tea.KeyTab}
	case "enter":
		return tea.KeyMsg{Type: tea.KeyEnter}
	case " ":
		return tea.KeyMsg{Type: tea.KeySpace, Runes: []rune{' '}}
	default:
		return tea.KeyMsg{Type: tea.KeyRunes, Runes: []rune(k)}
	}
}

func TestTreeFoldAndSelect(t *testing.T) {
	groups := []TreeGroup{
		{
			Name:     "Engineering",
			Expanded: false,
			Skills: []TreeSkill{
				{Name: "implement", Selected: false},
				{Name: "tdd", Selected: false},
				{Name: "no-comments", Selected: false},
				{Name: "code-review", Selected: false},
				{Name: "blast-radius", Selected: false},
				{Name: "git-flow", Selected: false},
				{Name: "principle-build-the-lever", Selected: false},
				{Name: "principle-make-operations-idempotent", Selected: false},
			},
		},
		{
			Name:     "Productivity",
			Expanded: false,
			Skills: []TreeSkill{
				{Name: "unslop", Selected: false},
			},
		},
	}

	m := NewTreeModel("Select Skills", groups)

	// Collapsed view shows only 2 group rows.
	if rows := m.visibleRows(); len(rows) != 2 {
		t.Fatalf("expected 2 visible rows when collapsed, got %d", len(rows))
	}

	// Expand Engineering with right arrow.
	next, _ := m.Update(keyMsg("right"))
	m = next.(TreeModel)
	if !m.Groups[0].Expanded {
		t.Fatal("expected Engineering group to expand")
	}
	if rows := m.visibleRows(); len(rows) != 10 {
		t.Fatalf("expected 10 visible rows after expanding Engineering, got %d", len(rows))
	}

	// Move down to 'implement' and toggle with space -> auto-selects dependencies across groups (including unslop).
	next, _ = m.Update(keyMsg("down"))
	m = next.(TreeModel)
	next, _ = m.Update(keyMsg(" "))
	m = next.(TreeModel)

	selected := m.SelectedSkills()
	selSet := make(map[string]bool)
	for _, s := range selected {
		selSet[s] = true
	}
	for _, req := range []string{"implement", "tdd", "no-comments", "code-review", "git-flow", "unslop"} {
		if !selSet[req] {
			t.Fatalf("expected %q to be auto-selected, got %v", req, selected)
		}
	}

	// Render check: should show indented skills and group badge.
	view := m.View()
	if !strings.Contains(view, "▾ [x] Engineering (8/8)") || !strings.Contains(view, "    [x] implement") {
		t.Fatalf("unexpected tree view output:\n%s", view)
	}

	// Toggle implement off -> partial group state [~].
	next, _ = m.Update(keyMsg(" "))
	m = next.(TreeModel)
	if !strings.Contains(m.View(), "▾ [~] Engineering (7/8)") {
		t.Fatalf("expected partial group state [~], got:\n%s", m.View())
	}

	// Fold parent from child row with left arrow.
	next, _ = m.Update(keyMsg("left"))
	m = next.(TreeModel)
	if m.Groups[0].Expanded || m.Cursor != 0 {
		t.Fatalf("expected Engineering to collapse and cursor to return to 0, got expanded=%v cursor=%d", m.Groups[0].Expanded, m.Cursor)
	}

	// Confirm with enter.
	next, _ = m.Update(keyMsg("enter"))
	m = next.(TreeModel)
	if !m.Confirmed {
		t.Fatal("expected Confirmed=true on enter")
	}
}
