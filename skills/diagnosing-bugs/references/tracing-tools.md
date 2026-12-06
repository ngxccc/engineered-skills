# Tracing Tools Playbook

Read this reference during Phase 1 or Phase 4 of `diagnosing-bugs` when picking an inspection or profiling tool. Redact auth headers, tokens, cookies, and PII (`<REDACTED>`) before pasting any output.

## 1. Chrome DevTools Protocol (`chrome-cdp`) and Browser Traces

Use `chrome-cdp` when a bug lives in rendering, client state, hydration, WebSocket/SSE streams, cookies, or browser-only network timing.

- **Launch an isolated debug browser** (never reuse a personal profile with live credentials unless explicitly needed):
  ```bash
  google-chrome --headless=new --remote-debugging-port=9222 --user-data-dir=/tmp/cdp-debug-$$ "http://localhost:3000"
  ```
- **Verify CDP target list**:
  ```bash
  curl -s http://127.0.0.1:9222/json/list
  ```
- **What to capture over CDP**:
  - `Runtime.consoleAPICalled` and `Runtime.exceptionThrown` for uncaught client errors and console warnings.
  - `Network.requestWillBeSent`, `Network.responseReceived`, and `Network.loadingFailed` for status codes, redirects, CORS failures, and request/response timing.
  - `DOM.getDocument` / `Runtime.evaluate` to inspect actual mounted DOM state or storage (`localStorage`, cookies without printing secrets).
  - `Tracing.start` / `Tracing.end` or `Performance.getMetrics` for layout thrash, long tasks (>50ms), and memory leaks.
- **Playwright trace (alternative for scripted repros)**:
  ```bash
  npx playwright test <spec> --trace on
  npx playwright show-trace test-results/<run>/trace.zip
  ```
- **Rule**: Keep CDP probes read-only where possible, close the `/tmp/cdp-debug-*` browser instance when done, and turn the repro into a Playwright/browser test if a browser seam is required.

## 2. Breakpoint Debuggers (DAP / CLI)

Prefer setting a breakpoint and inspecting live frame state over scattering print statements.

- **DAP (`xd://debug` when available)**: `launch` -> `set_breakpoint` -> `evaluate` expressions in the paused frame.
- **Go (`dlv`)**:
  ```bash
  dlv test ./path/to/pkg -- -test.run TestName
  # inside dlv: break file.go:42 | continue | print varName | locals | goroutines | stack
  ```
- **Node.js / TypeScript (`--inspect-brk`)**:
  ```bash
  node --inspect-brk=127.0.0.1:9229 dist/index.js
  # attach Chrome DevTools (chrome://inspect) or CDP WebSocket from /json/list
  ```
- **Python (`debugpy` / `pdb`)**:
  ```bash
  python3 -m pdb script.py
  # or remote DAP: python3 -m debugpy --listen 127.0.0.1:5678 --wait-for-client script.py
  ```

## 3. HTTP, API, and Distributed Traces

- **Timing breakdown with `curl`**:
  ```bash
  curl -sS -o /dev/null -w "dns=%{time_namelookup}s connect=%{time_connect}s tls=%{time_appconnect}s ttfb=%{time_starttransfer}s total=%{time_total}s code=%{http_code}\n" "http://127.0.0.1:3000/api/health"
  ```
- **Correlation across services**: pass or extract a single `X-Request-Id` / `traceparent` header, then filter structured logs by that ID across API, worker, and DB boundaries.
- **SSE / streaming endpoints**: use `curl -N -v <url>` to verify chunk arrival timing and flush behavior instead of waiting for connection close.

## 4. Database and Performance Profiling

- **PostgreSQL query plan**: run `EXPLAIN (ANALYZE, BUFFERS)` on the exact parameterized query; look for sequential scans on large tables, row-estimate mismatches, and high `shared read` counts.
- **Go CPU / heap / goroutine profiles**:
  ```bash
  go test -cpuprofile=/tmp/cpu.prof -memprofile=/tmp/mem.prof -bench=BenchmarkName ./pkg
  go tool pprof -top /tmp/cpu.prof
  ```
- **Node.js CPU / heap profiles**:
  ```bash
  node --cpu-prof --heap-prof dist/entry.js
  ```

## 5. Git Bisection for Regressions

When a bug appeared between a known-good commit and `HEAD`, automate binary search with the Phase 1 red-capable command:

```bash
git bisect start HEAD <known-good-sha>
git bisect run <repro-command>
# after finding the offending commit:
git bisect reset
```

## 6. Desktop Apps (Electron, Tauri, Native)

Desktop bugs often split across a WebView/renderer UI and a host/main process. Instrument both sides and trace across the IPC boundary.

- **Electron renderer (`chrome-cdp`)**: launch the app with `--remote-debugging-port=9222`, then inspect targets via `curl -s http://127.0.0.1:9222/json/list` for DOM, Console, Network, and performance traces.
- **Electron main process (Node.js)**: launch with `--inspect=127.0.0.1:9229` (or `--inspect-brk=9229`) to debug main-process handlers, native modules, SQLite, and background workers.
- **IPC boundary**: pass or log a correlation ID at `ipcRenderer.invoke` and `ipcMain.handle` so renderer errors map cleanly to main-process failures.
- **Tauri / Rust host**: run with `RUST_LOG=debug` (or crate-scoped `RUST_LOG=app=debug,tauri=info`), attach `rust-lldb` / `rust-gdb` for host breakpoints, and open the WebView DevTools in debug builds for UI/network inspection.
- **Process, logs, and OS resources**:
  ```bash
  # Capture full stdout/stderr across restarts
  <desktop-app-cmd> 2>&1 | tee /tmp/desktop-debug.log
  # Inspect open files, SQLite locks, and sockets for a running PID
  lsof -p <pid>
  ss -tpn | grep <pid>
  ```
