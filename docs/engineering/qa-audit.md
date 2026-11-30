## What it does

`qa-audit` spawns a fresh, read-only subagent to test the running application end-to-end through the project `verify-<app>` skill. It checks performance claims with `/benchmark-checklist` when requested, separates failures into `DOC DRIFT` or `BUG`, checks open GitHub issues for duplicates, and drafts a bug report for confirmation.

## When to reach for it

Run `/qa-audit` or `/qa-audit <feature>` right after `/implement` or `/implement-spec`. Use it whenever you want an independent user-level check outside the coding context.

## Common questions

**Does it work on desktop or system apps, not just web?**

Yes for Electron or WebView apps via CDP, CLI or TUI daemons via PTY, tmux, HTTP, or IPC, and native GUIs with AT-SPI or test runners. For native GUIs without programmatic handles, it stops and reports the gap rather than clicking screen coordinates blindly.

**Will it create GitHub issues automatically?**

No. It searches open issues for duplicates first, formats the draft against `.github/ISSUE_TEMPLATE/bug_report.yml`, and waits for confirmation before creating the issue.

## It's working if

- A fresh subagent ran `Launch`, `Doctor`, `Drive`, and `Cleanup` with surviving evidence.
- Every failure is marked either `DOC DRIFT` for `/maintain-verification-skill` or `BUG` with a deduplicated draft awaiting confirmation.
