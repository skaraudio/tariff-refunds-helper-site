---
name: browser-workflow-audit
description: "Audits and speeds up this site's browser automation - page readiness, animated sections, screenshot capture and the agent instructions that describe them - using measured before/after trials. Use when asked to audit, benchmark, fix or speed up a browser, screenshot or Chrome DevTools MCP workflow, or when agents keep capturing zero counters, blank sections or an unfinished result. Not for simply viewing a page (chrome-devtools), testing an app feature, or grading UI (ux-score-gate)."
---

# Audit a browser workflow

Find what makes the workflow wrong or slow, prove it with a trial, fix only that, and prove the fix. Correct output
comes first: a faster capture of the wrong state is a regression.

**Owns:** the requested browser workflow, its helpers, its evidence and the accuracy of its instructions.
**Does not own:** application redesign, browser migration, production auth, credentials, MCP server config, or
publishing to other repos, unless the current request includes them.

"Your" page, process or directory means one this task created. Leave the rest alone; it may belong to the user or
another agent.

## Pick the mode

| Request | Do | End with |
| --- | --- | --- |
| review, audit | Steps 1-4 | Findings, or "nothing worth changing", and no edits |
| fix, optimize, speed up | Steps 1-6 | Verified change |
| install or publish across repos | Steps 1-6, then Publish | Verified remote commits |

If a request combines modes, use the furthest one it asks for. Repo rules override this skill. If a trial shows one of
them is wrong, report it, and correct it only if the request includes fixing. This skill grants no permission to deploy,
send messages, change production auth or write to a provider. Commits and pushes follow the repo's rules.

## What this repo already decides

Read the owner before you rely on a row. These are the rules a generic audit gets wrong here.

| Topic | Rule | Owner |
| --- | --- | --- |
| Uploads persist | Submitting a PDF saves data. Never submit one to time, warm up or retry a workflow; time read-only pages instead. The results panel appears only after an upload, so report it as not measured unless the request allows one. | `.claude/skills/chrome-devtools/SKILL.md`, `.claude/skills/ux-score-gate/SKILL.md` |
| Zero counters | The three counters start at 0 and stay there, with no error on the page, when `/api/stats` fails. After a good reply they count up for 1.5 s once in view, and they refetch every 30 s. Check the `/api/stats` status and the final numbers, not that the cards are visible. | `components/StatsCounter.jsx` |
| Blank sections | The sections below the hero start invisible and fade in once when scrolled into view, so a full-page capture of a fresh page can show empty space. Scroll through the page before capturing it. | `components/HowItWorks.jsx`, `components/TariffCodesInfo.jsx` |
| Upload progress | The progress bar is simulated and stops at 90% until the server answers. It is not a timing source. Judge a result only once the results panel or an error shows. | `components/FileUpload.jsx` |
| Port | `npm run run2` serves port 3014. `npm run dev` sets no port, so it does not serve the address the docs use. | `package.json` |
| Browser tools | `.mcp.json` sets up only `next-devtools`. Use the browser tools your client has attached. If there are none, audit from source and say so. | `.mcp.json`, `.claude/skills/ux-score-gate/SKILL.md` |
| Public repo | Never put a PC name, agent or session ID in its issues or comments. | `.claude/rules/workflow.md` |

## 1. Map the workflow

- If the request names no helper, find what produced the bad output first: the command, file name or session that made
  it.
- Read that helper and the browser docs that cover it: `.claude/skills/chrome-devtools/SKILL.md` and
  `.claude/skills/ux-score-gate/SKILL.md`.
- List the browser tools attached to this session and read their live schemas. A configured server or installed package
  is not proof that the tool is attached.
- Start the app only the way the repo says to: `npm run run2`, which serves `http://localhost:3014`. Reuse it if it is
  already running. Start it only after the side-effect read in step 2.
- Put scratch and captures in a new `.claude/temp/workspace/tasks/<task-slug>-<UUID>/` directory, with captures in its
  `outputs/` folder, and confirm the path is git-ignored.
- Record host, client, branch, HEAD, dirty files, and tool, browser and helper versions.
- For each target, write down the exact URL with query, the section or result you need, and an element that appears only
  when the right data has loaded.
- One agent drives each browser server. Subagents, if allowed, research, review or edit separate files.
- Send browser calls one at a time, combine related reads into one script, and take a fresh snapshot before using
  element UIDs. Do not use an evaluate tool to resubmit a form or skip a navigation wait.

## 2. Contain side effects before the first page load

Even a review can change data, because GET handlers can write. Here a PDF submitted on a local page is saved for real.
Use a local or test environment unless the request names production, and check what it writes to before trusting the
word "local". A separate or headless profile isolates cookies, not the database.

- Before starting the app, invoking a handler or opening a page, read what it sets off: boot hooks, schedulers and queue
  workers, then mount, prefetch, timers, navigation and exit, down to the server handlers.
- Use records you are allowed to change, or block writes at the browser or network layer. Read "Write-safety boundary"
  in `.claude/skills/ux-score-gate/SKILL.md` before you touch the upload form.
- A page-level `fetch` or XHR override misses beacons, workers, WebSockets and server rendering.
- Confirm that the block works from its own record of what it stopped, plus the server log or a read-only query where
  you can reach one. Check it again after any reload or viewport change. If it is missing, stop, go to `about:blank`,
  and report what fired as possible writes.
- A contained run proves nothing about provider effects or server-side authorization.

## 3. Measure readiness and capture separately

**Login.** The site is anonymous, so there is no session to check or reuse. Do not add another app's token. Never print
or save credentials, cookies or token-bearing URLs, guess credential variable names, or weaken auth to make a run pass.

**Readiness.** Ready means the final URL, HTTP status, record ID, query-driven state and visible content all match the
target. Check status yourself: Puppeteer `goto` resolves on 404 and 500, and returns `null` for a same-page fragment
change. Check query state directly: a page that dropped `?view=full` can still show the right heading. Network idle, a
stable DOM, a fixed sleep or a page shell is not readiness. Tell a valid empty result apart from loading and from an
error, and make sure a reused page is not still showing the previous record.

**Capture.** Set viewport, DPR and mobile/touch before loading. Say whether a capture shows only the document or the
loaded data, and open every image before describing it. A new helper browser does not inherit your page's stubs, scroll
position or UI state. If an output path is refused, treat that as final and use an allowed one, never another spelling
of it. Large inline MCP captures land in the OS temp folder and can hold private data: read the file, then delete it.

**Trials.** Measure the unmodified workflow before editing anything; that is the "before" number.

- This repo has no capture helper. If the request adds one, time it first against a `127.0.0.1` fixture with fixed
  delays, dummy data and no real credentials, and say that this measures the helper, not the server.
- Time the whole helper process and each stage. Count model turns as a stage: they often cost more than the browser
  work. Navigation Timing has one entry per document, so it does not time client-side route changes.
- Keep the URL, record, viewport, format, cache state, blocking and success test the same, and alternate variants. If
  variants wait for different data, it is not a speedup. Report first visits separately.
- Say which reads were stubbed. A stubbed reply does not measure the server.
- Run 5 successes per variant, or 3 if a run is expensive. Stop a variant after 3 failures and call it unreliable.
- Report median, range, and every failure and timeout. A variant that fails more often is not an improvement, however
  fast its median.
- Call a variant faster only if the ranges do not overlap; otherwise report no measurable difference. With 3 runs each,
  two identical variants separate that way about 1 time in 10, so call that result indicative.

## 4. Check claims against the installed version

For each claim that drives a decision, record the claim, installed version, source (local file, or official URL with
date), what you reproduced, and the decision. The live schema and version-matched local source beat web docs, which
track the newest release. Mark anything unproven as unverified.

For Chrome DevTools MCP, read [references/chrome-mcp-traps.md](references/chrome-mcp-traps.md) before trusting a
"successful" navigation or adding a blocking flag. Reproduce tool behavior on a loopback fixture with your own
`--headless --isolated` server, never in the user's own Chrome.

Sources: [MCP tools](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/main/docs/tool-reference.md),
[MCP flags](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/main/docs/configuration.md),
[Puppeteer goto](https://pptr.dev/api/puppeteer.page.goto),
[waitForFunction](https://pptr.dev/api/puppeteer.page.waitforfunction),
[Navigation Timing](https://www.w3.org/TR/navigation-timing-2/),
[Chrome performance panel](https://developer.chrome.com/docs/devtools/performance/reference).

## 5. Fix what the evidence shows

Common causes: capturing before sections fade in, redundant calls or turns, fixed sleeps, oversized captures, stale
schemas, shared output paths.

A helper should validate the URL, keep its query and fragment, reject a wrong status or destination, bound every wait,
refuse to overwrite output, redact tokens from errors, and name the check that failed. A bare timeout does not tell the
next agent whether the page, the query or the data was wrong.

- Do not change application code only to improve a number.
- Fix the one canonical instruction file and its pointers, and delete the text it replaces.
- Put measured numbers in a dated evidence note, not in general rules.
- Ask before changing MCP server config. Never add URL-blocking flags to a server attached to the user's own Chrome.

## 6. Try to break the fix

Run the changed workflow against missing content, 404 and 500, a failed `/api/stats` reply, a fragment URL, reload, lost
context and existing output file. A file without a `.pdf` name shows the upload error without sending anything. Use
blocked or fake data for unsafe cases. Compare final images as well as times. Add permanent tests only if asked or
required.

Then follow the repo's review policy: `.claude/rules/review-and-iteration.md`, where a skill or rule file needs at least
one independent review round, and `.claude/rules/subagent-review.md` for code. For a large instruction rewrite, have a
separate agent try a realistic request from the raw files, without telling it the answer you expect. Fix what it finds
and rerun the affected cases.

Stop when the output is correct and the trials show no other cost worth fixing in scope.

## Report

1. Result in one line.
2. Table: target, before, after (if changed), runs, failures.
3. Findings by severity, or changes by file and line.
4. What was not verified, and why. Include any possible live write.
5. Commit, push, pending deploy and cleanup state.

## Publish (only when asked)

Each repo keeps its own version of this skill. Port the generic steps, never copy one repo's version over another's, and
keep each repo's own auth, port and tool rules. If the request does not name the repos, confirm the list first. Skip
linked worktrees.

Find each repo's real root, skill location and existing links. Preserve dirty work and commit only your files. Before
pushing, list the commits the push would send, because unrelated ones can go with it. No force push or history rewrite.
Verify the remote commit's contents, and name any repo left local-only. Report separately whether each client lists the
skill, runs it when named, and picks it on its own.

## Clean up

Close your pages and processes and delete your scratch, but keep files the user asked for. Exit handlers can save, so
where you blocked writes, close the page while the block still holds. Delete only your own task directory, after
checking its full path. Never clean up by age; that deletes other sessions' work.
