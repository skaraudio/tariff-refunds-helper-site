# Chrome DevTools MCP traps that corrupt an audit

Reference for [../SKILL.md](../SKILL.md). Skip it when the audited workflow does not use Chrome DevTools MCP.

The "Observed" results were reproduced on 2026-12-24 with `chrome-devtools-mcp` 1.15.0 against a loopback fixture, using
throwaway headless browsers. This repo configures no Chrome DevTools server, so check which version your client
attached. On any version other than 1.15.0, recheck the rows you rely on.

## False success and lost state

| Trap | Observed | Do this |
| --- | --- | --- |
| `navigate_page` says "Successfully navigated" for a 404, a 500 and a redirect to login | All three reported success; the redirect line even named the original URL | Read `location.href` and `performance.getEntriesByType('navigation')[0].responseStatus` |
| `initScript` covers one navigation | Kept after a desktop-only `emulate`; gone after a reload and after `emulate` turned on mobile/touch | Recheck your blocking after either; reload only through `navigate_page` with `initScript` |
| `emulate` resets what you omit | Omitting the viewport or the color scheme reset it; `extraHttpHeaders` persisted and reached another origin | Send every field each time; never put a credential in `extraHttpHeaders` |
| `wait_for` matches hidden text | Matched text inside `display:none`; timed out with `visible: true` | Prefer a readiness predicate that checks the record; otherwise pass `visible: true` |
| `evaluate_script` accepts `confirm()` | Returned `true` by default, `false` with `dialogAction: "dismiss"` | Pass `dialogAction: "dismiss"` whenever a script could open a dialog |
| `evaluate_script` waits for a stable DOM | About 3.1 s per call on a constantly changing page, about 0.1 s with `waitForStableDom: false` | Pass `false` for reads, and keep the setting the same across variants |
| `get_network_request` prints HttpOnly cookies | A synthetic HttpOnly cookie appeared in the output | Never paste its output. An unread `no-store` body gave up after 5 s here; on 1.11.0 it hung the server for good |
| `take_screenshot` with `filePath` | Overwrote an existing file silently; refused a path outside the allowed roots | Use a new filename in your own directory; treat a refusal as final |

## Blocking writes at the server

These flags are stronger than an in-page stub, but only on a server and browser you started for the trial.

- **Never add them to a shared MCP config whose server attaches to the user's own Chrome** (`--autoConnect`,
  `--browserUrl`). In an attached test, `--blockedUrlPattern` also blocked requests from a tab the MCP server had not
  opened, so it could break the user's tabs and other agents' work. The test attached with `--browserUrl`;
  `--autoConnect` passes the same blocklist through the same connect code but was not run.
- `--blockedUrlPattern "*://HOST:PORT/PATH/*"` stopped `fetch`, beacon, worker and WebSocket requests, before and after
  a reload. Without the port it blocked nothing on a dev server. With an `http://` pattern, WebSockets got through.
- `mock_network` with `abort: true` stopped the same requests except WebSockets. It needs `--categoryNetworkMocks`. Its
  tool description says it disables the page's HTTP cache, so do not time with it, and that service workers can bypass
  it.
- Both match URLs, not methods, so reads on the same path are blocked too.
- Server-side rendering still runs for any page whose URL you allow.

To rerun a check, start a separate server with `--headless --isolated` against a `127.0.0.1` fixture, count requests on
the fixture side, and include an unblocked control so a pass can fail.
