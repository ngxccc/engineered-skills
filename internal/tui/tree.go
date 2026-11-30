package tui

import (
	"fmt"
	"strings"

	"engineered-skills/internal/config"
	tea "github.com/charmbracelet/bubbletea"
)

// TreeSkill represents a selectable skill leaf inside a TreeGroup.
type TreeSkill struct {
	Name        string
	Description string
	Selected    bool
}

// TreeGroup represents a collapsible category folder containing skills.
type TreeGroup struct {
	Name     string
	Expanded bool
	Skills   []TreeSkill
}

type visibleRow struct {
	groupIdx int
	skillIdx int // -1 when row is a group header
}

// TreeModel is a single-screen Bubble Tea model for folding groups and selecting skills.
type TreeModel struct {
	Title     string
	Groups    []TreeGroup
	Cursor    int
	ScrollTop int
	Height    int
	Confirmed bool
	Quitting  bool
}

func NewTreeModel(title string, groups []TreeGroup) TreeModel {
	return TreeModel{
		Title:  title,
		Groups: groups,
		Height: 24,
	}
}

func (m TreeModel) Init() tea.Cmd { return nil }

func (m TreeModel) visibleRows() []visibleRow {
	var rows []visibleRow
	for gi, g := range m.Groups {
		rows = append(rows, visibleRow{groupIdx: gi, skillIdx: -1})
		if g.Expanded {
			for si := range g.Skills {
				rows = append(rows, visibleRow{groupIdx: gi, skillIdx: si})
			}
		}
	}
	return rows
}

func (m *TreeModel) clampCursor(rows []visibleRow) {
	if len(rows) == 0 {
		m.Cursor = 0
		m.ScrollTop = 0
		return
	}
	if m.Cursor < 0 {
		m.Cursor = 0
	} else if m.Cursor >= len(rows) {
		m.Cursor = len(rows) - 1
	}

	viewRows := m.maxVisibleListRows()
	if m.Cursor < m.ScrollTop {
		m.ScrollTop = m.Cursor
	} else if m.Cursor >= m.ScrollTop+viewRows {
		m.ScrollTop = m.Cursor - viewRows + 1
	}
	if m.ScrollTop < 0 {
		m.ScrollTop = 0
	}
}

func (m TreeModel) maxVisibleListRows() int {
	// Reserve 2 lines for header + footer help.
	avail := m.Height - 3
	if avail < 6 {
		return 6
	}
	return avail
}

func (m *TreeModel) selectWithDependencies(skillName string) {
	depSet := make(map[string]bool)
	for _, d := range config.ResolveDependencies([]string{skillName}) {
		depSet[d] = true
	}
	for gi := range m.Groups {
		for si := range m.Groups[gi].Skills {
			if depSet[m.Groups[gi].Skills[si].Name] {
				m.Groups[gi].Skills[si].Selected = true
			}
		}
	}
}

func (m TreeModel) Update(msg tea.Msg) (tea.Model, tea.Cmd) {
	rows := m.visibleRows()
	switch msg := msg.(type) {
	case tea.WindowSizeMsg:
		if msg.Height > 0 {
			m.Height = msg.Height
			m.clampCursor(rows)
		}
	case tea.KeyMsg:
		if len(rows) == 0 {
			if msg.String() == "ctrl+c" || msg.String() == "q" || msg.String() == "esc" {
				m.Quitting = true
				return m, tea.Quit
			}
			return m, nil
		}
		cur := rows[m.Cursor]
		switch msg.String() {
		case "ctrl+c", "q", "esc":
			m.Quitting = true
			return m, tea.Quit
		case "up", "k":
			if m.Cursor > 0 {
				m.Cursor--
			} else {
				m.Cursor = len(rows) - 1
			}
		case "down", "j":
			if m.Cursor < len(rows)-1 {
				m.Cursor++
			} else {
				m.Cursor = 0
			}
		case "right", "l":
			if cur.skillIdx == -1 {
				m.Groups[cur.groupIdx].Expanded = true
			}
		case "left", "h":
			if cur.skillIdx == -1 {
				m.Groups[cur.groupIdx].Expanded = false
			} else {
				m.Groups[cur.groupIdx].Expanded = false
				for idx, r := range m.visibleRows() {
					if r.groupIdx == cur.groupIdx && r.skillIdx == -1 {
						m.Cursor = idx
						break
					}
				}
			}
		case "tab":
			m.Groups[cur.groupIdx].Expanded = !m.Groups[cur.groupIdx].Expanded
			if !m.Groups[cur.groupIdx].Expanded && cur.skillIdx != -1 {
				for idx, r := range m.visibleRows() {
					if r.groupIdx == cur.groupIdx && r.skillIdx == -1 {
						m.Cursor = idx
						break
					}
				}
			}
		case "c", "C":
			anyExpanded := false
			for _, g := range m.Groups {
				if g.Expanded {
					anyExpanded = true
					break
				}
			}
			for gi := range m.Groups {
				m.Groups[gi].Expanded = !anyExpanded
			}
			if anyExpanded && cur.skillIdx != -1 {
				for idx, r := range m.visibleRows() {
					if r.groupIdx == cur.groupIdx && r.skillIdx == -1 {
						m.Cursor = idx
						break
					}
				}
			}
		case " ":
			if cur.skillIdx == -1 {
				g := &m.Groups[cur.groupIdx]
				allSelected := len(g.Skills) > 0
				for _, sk := range g.Skills {
					if !sk.Selected {
						allSelected = false
						break
					}
				}
				for si := range g.Skills {
					g.Skills[si].Selected = !allSelected
				}
				if !allSelected {
					for _, sk := range g.Skills {
						m.selectWithDependencies(sk.Name)
					}
				}
			} else {
				sk := &m.Groups[cur.groupIdx].Skills[cur.skillIdx]
				sk.Selected = !sk.Selected
				if sk.Selected {
					m.selectWithDependencies(sk.Name)
				}
			}
		case "a", "A":
			allSelected := true
			for _, g := range m.Groups {
				for _, sk := range g.Skills {
					if !sk.Selected {
						allSelected = false
						break
					}
				}
				if !allSelected {
					break
				}
			}
			for gi := range m.Groups {
				for si := range m.Groups[gi].Skills {
					m.Groups[gi].Skills[si].Selected = !allSelected
				}
			}
		case "enter":
			m.Confirmed = true
			return m, tea.Quit
		}
	}

	m.clampCursor(m.visibleRows())
	return m, nil
}

func (m TreeModel) SelectedSkills() []string {
	var selected []string
	for _, g := range m.Groups {
		for _, sk := range g.Skills {
			if sk.Selected {
				selected = append(selected, sk.Name)
			}
		}
	}
	return selected
}

func (m TreeModel) View() string {
	if m.Confirmed {
		count := len(m.SelectedSkills())
		return GreenStyle.Render("✓ "+m.Title+":") + " " + BoldStyle.Render(fmt.Sprintf("%d selected", count)) + "\n"
	}
	if m.Quitting {
		return ""
	}

	var b strings.Builder
	b.WriteString(CyanStyle.Render("? "+m.Title) + " " + GrayStyle.Render(fmt.Sprintf("(%d selected)", len(m.SelectedSkills()))) + "\n")

	rows := m.visibleRows()
	viewRows := m.maxVisibleListRows()
	end := m.ScrollTop + viewRows
	if end > len(rows) {
		end = len(rows)
	}

	for i := m.ScrollTop; i < end; i++ {
		r := rows[i]
		pointer := UnselectedPointerStyle.Render(" ")
		if m.Cursor == i {
			pointer = PointerStyle.Render("❯")
		}

		if r.skillIdx == -1 {
			g := m.Groups[r.groupIdx]
			arrow := "▸"
			if g.Expanded {
				arrow = "▾"
			}
			selCount := 0
			for _, sk := range g.Skills {
				if sk.Selected {
					selCount++
				}
			}
			box := GrayStyle.Render("[ ]")
			if selCount == len(g.Skills) && len(g.Skills) > 0 {
				box = GreenStyle.Render("[x]")
			} else if selCount > 0 {
				box = YellowStyle.Render("[~]")
			}
			label := g.Name
			if m.Cursor == i {
				label = BoldStyle.Render(label)
			}
			countBadge := GrayStyle.Render(fmt.Sprintf("(%d/%d)", selCount, len(g.Skills)))
			b.WriteString(fmt.Sprintf("%s%s %s %s %s\n", pointer, arrow, box, label, countBadge))
		} else {
			sk := m.Groups[r.groupIdx].Skills[r.skillIdx]
			box := GrayStyle.Render("[ ]")
			if sk.Selected {
				box = GreenStyle.Render("[x]")
			}
			name := sk.Name
			if m.Cursor == i {
				name = BoldStyle.Render(name)
			}
			desc := ""
			if sk.Description != "" {
				desc = " " + GrayStyle.Render("- "+sk.Description)
			}
			b.WriteString(fmt.Sprintf("%s    %s %s%s\n", pointer, box, name, desc))
		}
	}

	b.WriteString(GrayStyle.Render("  ↑/↓ move • ←/→/tab fold • space toggle • a all • c fold all • enter confirm"))
	return b.String()
}

// RunSkillTree renders a single-screen collapsible skill tree and returns selected skill names.
func RunSkillTree(title string, groups []TreeGroup) ([]string, bool, error) {
	p := tea.NewProgram(NewTreeModel(title, groups))
	m, err := p.Run()
	if err != nil {
		return nil, false, err
	}
	res := m.(TreeModel)
	if res.Quitting {
		return nil, true, nil
	}
	return res.SelectedSkills(), false, nil
}
