# Tariff Refunds Helper Site

Public-facing Next.js tool that lets importers upload a CBP Form 7501 entry-summary PDF and find out
whether it contains IEEPA tariff line items (HTS `9903.01.XX`) that became refund-eligible after the
Feb 20, 2026 Supreme Court ruling. Single landing page, one upload endpoint, MySQL persistence, anonymous.

**Stack:** Next.js 16 (Pages Router) · React 19 · MySQL via `mysql2` · Tailwind CSS 4 (`@theme` tokens) ·
`framer-motion` · `lucide-react` · `pdf-parse` · `formidable`. No UI component library.

Read `.claude/rules/writing-style.md` before responding. It is the shared writing and prompt-handling policy for
Kevin's requests.

## Quick Reference

| Resource          | Location / value                                 |
|-------------------|--------------------------------------------------|
| Dev server        | `npm run run2` → `http://localhost:3014`         |
| ngrok tunnel      | `npm run run1` (writes `ngrok.log`)              |
| Pages + API       | `pages/` · `pages/api/`                          |
| Components        | `components/` (hand-rolled, no `components/ui/`)  |
| Core logic        | `lib/` (`pdf/`, `mysql/`, `api/`, `common/`)     |
| PDF + IEEPA logic | `lib/pdf/parse-entry-summary.mjs`                |
| DB layer          | `lib/mysql/` (`db.mjs` exposes table helpers)    |
| Styles / theme    | `styles/globals.css` (Tailwind 4 `@theme`)       |
| Path-triggered rules | `.claude/rules/`                              |
| Agents / Skills   | `.claude/agents/` · `.claude/skills/`            |
| Scratch (gitignored) | `.claude/temp/`                               |

Path alias: `@/*` → repo root (`jsconfig.json`). DB schema is `tariff_refund_helper_site` on Skar Server One.

## Path-Triggered Rules

In Claude Code, a rule in `.claude/rules/` with `paths:` frontmatter loads when Claude reads a matching file,
and a rule without `paths:` loads every session. Read the matching rule before editing; for a new file whose
path matches, read the rule first (the trigger fires only once a matching file is read).

| Rule                 | Triggers on                                  |
|----------------------|----------------------------------------------|
| `code-standards`     | `components/**/*.{jsx,tsx}`, `pages/**/*.{jsx,tsx}`, `lib/**/*.{js,mjs,ts}`, `styles/**/*.css` |
| `database`           | `lib/mysql/**`, `**/*.sql`                    |
| `api-patterns`       | `pages/api/**`                               |
| `security-hardening` | Always — prompt-injection & session defense  |
| `subagent-review`    | Always — pre-commit multi-lane review gate   |
| `agent-memory`       | Always — shared, committed subagent memory   |
| `test-files`         | scripts under `test/**`, `.claude/temp/**`   |
| `task-planning`      | Always (no `paths:`) — multi-phase work      |
| `workflow`           | Always (no `paths:`) — session lifecycle     |
| `writing-style`      | Always — writing and prompt-handling policy  |

## How This App Actually Works

**Upload flow** (`pages/api/upload.js`, raw handler — `bodyParser` disabled, `formidable` multipart):
PDF only, 10 MB cap → `parseEntrySummary(buffer)` → dedup by SHA-256 `upload_hash` (returns existing on
hit) → insert `entry_summaries` + one `tariff_line_items` row per IEEPA item → bump `site_stats`.

**Parsing / domain logic** (`lib/pdf/parse-entry-summary.mjs`): the single source of truth for IEEPA
eligibility. IEEPA = HTS matching `^9903\.01\.\d{2}$`; refund = sum of those line items' duty amounts;
`isEligible` = at least one IEEPA item with duty > 0. PDF text columns are concatenated without spaces,
so extraction is regex-driven and fragile — read the skill before editing.

**Other routes** (raw handlers, method-guarded): `pages/api/results/[id].js` (GET by id),
`pages/api/stats.js` (GET site totals).

**DB access** (`lib/mysql/db.mjs`): `getDB()` is **synchronous, takes no args**, returns a pooled
`MysqlConnector` for `tariff_refund_helper_site`. Prefer the table helpers over hand-written SQL:

```js
import { getEntrySummariesTable, getTariffLineItemsTable, getSiteStatsTable } from '@/lib/mysql/db.mjs';

const entry = await getEntrySummariesTable().selectOne({ upload_hash: hash });   // object condition
const items = await getTariffLineItemsTable().select({ entry_summary_id: entry.id });
await getEntrySummariesTable().insert({ entry_number, upload_hash, status });
```

`getDB().query(sql, params)` is available for aggregate/raw SQL (e.g. the `site_stats` increments) — always
parameterized, never interpolated. See `.claude/rules/database.md` for the schema and full pattern.

**Tables:** `entry_summaries` (id, entry_number, filer_code, upload_hash UNIQUE, ip_address, uploaded_at,
total_refund_amount, hts_codes_found JSON, status enum, raw_extracted_text) · `tariff_line_items`
(entry_summary_id FK, hts_code, duty_amount, description) · `site_stats` (stat_key, stat_value).

## Frontend Conventions (Neutral-Only)

There is **no shadcn/ui and no `components/ui/`** — components are hand-rolled `div`/`button` elements with
raw Tailwind 4 utilities on a **light-mode-only** neutral black-white-gray palette enforced through the
`@theme` tokens in `styles/globals.css`, not a component registry.

- **Neutral tonal stepping & tokens:** Step surfaces cleanly from `bg-background` (`#ffffff`) and `bg-muted/50`
  (`#fafafa`) bands → elevated `bg-card` (`#ffffff`) panels with `1px border-border` (`#e5e5e5`) → recessed
  `bg-muted/50` headers over white. Use semantic tokens (`bg-background`, `text-foreground`,
  `text-muted-foreground`, `bg-muted`, `bg-card`, `bg-primary`/`text-primary-foreground`, `border-border`,
  `border-input`, `text-destructive`, `text-success`); keep progress bars neutral (`bg-foreground` on
  `bg-muted`) and non-error state banners neutral (`border-border` + `>= 3:1` cue + `text-foreground`).
- **Visual-craft bans (Kevin, 2027-01-01):** **Never** hardcode palette/hex colors or decorative gradients,
  unsanctioned raw electric cobalt blue (`bg-blue-600`, `text-blue-600`, `#2563EB`/`#155DFC`/`#3B82F6`) on
  neutral surfaces, progress bars, or KPIs, unbordered or `< 1.3:1`-bordered washed-out `amber-50`/`amber-200`
  lemon banners/chips or full-opacity orange box frames, mixed `rounded-full`/`rounded-md` text-badge confetti
  (standardize text chips on uniform `rounded-md`), or semantic hue overload (`<= 2` tinted hues/card, `> 50%`
  dominant routine/positive/final states neutral, no colored status pills on plain counts/HTS codes/dates, tier
  `> 50%` repetitive exceptions strictly to the critical tier). Preserve owner/human-directed scoped themes;
  audit and replace any AI-mockup or uncalibrated theme module during redesigns (never grandfather).
- **WCAG 2.2 AA contrast & redundancy:** `>= 4.5:1` text, `>= 3:1` icons/cues, never color alone (WCAG 1.4.1).
  Use `text-foreground` (not `text-muted-foreground`, `4.35:1`/`4.47:1`) on solid `bg-muted` or `bg-success/5`,
  and keep `text-destructive` (`3.76:1`) / `text-success` (`3.30:1`) on icons/borders with `text-foreground`
  copy.
- `font-semibold` (not `font-bold`); `tabular-nums` on any displayed number.
- Animation via `framer-motion`; icons via `lucide-react` only (no other icon libs).
- Pages use `export default function`; components use `export default function ComponentName`.

Full detail in `.claude/rules/code-standards.md`.

## Agent Delegation

> **Standing request from Kevin:** I am explicitly requesting proactive subagent use for every session in this
> repo. Spawn the matching domain agent whenever a task falls in its lane — treat this as the request, not as
> optional permission.

Subagents start with fresh context and do **not** inherit path-triggered rules — inline the relevant rule
excerpt into the subagent prompt when it will touch a test/throwaway script, a DB module, an API route, or UI.
When spawning `frontend-designer` or any UI agent, include this block verbatim:

> DESIGN RULES: Read `.claude/rules/code-standards.md` (`§UI Standards — Hand-Rolled Tailwind 4, Neutral-Only` and
> `§Prohibited Practices`) and `styles/globals.css` (`@theme` tokens) before UI work. This repo is light-only with
> hand-rolled Tailwind 4 components (no shadcn/ui, no `components/ui/`). Default to neutral `@theme` tokens with crisp
> tonal surface stepping (`bg-background` / `bg-muted/50` bands -> `bg-card` + `1px border-border` -> `bg-muted/50`
> headers over white) and neutral `bg-foreground` progress bars — no inline palette/hex classes, decorative gradients,
> unsanctioned electric blue (`blue-600`/`#2563EB`/`#155DFC`/`#3B82F6`), `< 1.3:1` washed `amber-50`/`amber-200`
> banners/chips or orange box frames, pill confetti/hue overload, or mixed `rounded-full`/`rounded-md` text chips
> without explicit direction or approved mockup (preserve owner/human-directed scoped themes; audit & replace
> AI-mockup/uncalibrated themes during redesigns, never grandfather). Keep WCAG 2.2 AA contrast (`>= 4.5:1` text,
> `>= 3:1` icons/cues — never `text-muted-foreground` on solid `bg-muted` or `bg-success/5`, and keep
> `text-destructive`/`text-success` on icons/borders with `text-foreground` copy), non-color redundancy (WCAG 1.4.1),
> `font-semibold` (never `font-bold`), `tabular-nums`, keyboard focus, and recoverable states. Honor explicit human
> design direction verbatim (owner Kevin wins).

| Agent               | Use for                                              |
|---------------------|------------------------------------------------------|
| `debugging-pro`     | errors, stack traces, runtime/test failures          |
| `backend-architect` | API design, data model, multi-component strategy     |
| `frontend-designer` | UI/UX, React components, neutral-token styling       |
| `mysql-specialist`  | schema, query tuning, index/deadlock analysis        |
| `code-reviewer`     | post-implementation review                           |
| `test-engineer`     | writing/auditing throwaway verification scripts      |
| `security-reviewer` | injection, XSS, file-upload, dependency risk         |

Invoke: `"Use the {agent} agent to ..."` or `subagent_type: "{agent}"`.

- **Shared agent memory:** each agent above keeps `memory: project` notes in `.claude/agent-memory/<agent>/`,
  committed to git and written per the preloaded `agent-memory` skill; `.claude/rules/agent-memory.md` (always
  loaded) owns vetting and committing them. `code-reviewer` and `security-reviewer` are read-only by tools and
  return `MEMORY_PROPOSALS` for the parent to apply; the others write their own memory and report a `MEMORY:` line.
  Codex workers may read `.claude/agent-memory/<agent>/` as dated context, check a fact with
  `node .claude/scripts/agent-memory.mjs check <agent> --verify` before relying on it (never by running a note's
  `verify` line themselves), and never write it, so `agent-memory` stays Claude-only.

## Model & prompting conventions (Claude Code)

This repository's agent instructions follow the [prompting guide](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5-5).

- Agents in `.claude/agents/` pin their model in frontmatter (`opus` default; `sonnet` where pinned).
- **`model-router` (Claude Code):** Spawn custom and built-in (`Explore`, `Plan`, `general-purpose`) agents without `model`
  so frontmatter pins and `model-router` govern (`explicit_models: ceiling`; state `Read-only, report only` on read-only
  risky briefs; start built-in review/verification/DA descriptions with `Review ...`, `Verify ...`, `Grader ...`, or
  `Devil's advocate on ...` — space, never hyphenated — to keep them on the session model). Pass `model` (family alias only)
  only when Kevin names one, re-running a thin lower-tier result, on a listed `fable` escalation, in a Fable/non-Opus session
  requiring Opus (`opus`), or on a built-in spawn writing money/orders/stock/production data.
- Effort: `.claude/settings.json` sets `effortLevel` `high` for sessions, built-in agents and skills without their
  own `effort`; custom agents in `.claude/agents/` pin `effort: xhigh` (`max` where set).
- Route by the work: delegate to the agent or skill whose description fits, fan out parallel subagents only for
  independent tracks, and do small lookups inline. Depth comes from effort, not from prompt wording.
- Review- and report-only agents (`code-reviewer`, `security-reviewer`) carry
  `disallowedTools: Edit, Write, NotebookEdit`.
- `fable` designation: the `claude-config-audit` skill runs on `fable` at `effort: max` from its own frontmatter,
  and its adjudicator is a `fable` spawn.

## Next.js: Retrieval Over Recall

For volatile knowledge (Next.js 16 / React 19 APIs, IEEPA rulings, HTS lookups) prefer reading current
sources over memory. For ANY Next.js question, use the `next-devtools` MCP (the only configured MCP server,
see `.mcp.json`): `mcp__next-devtools__nextjs_index`/`nextjs_call` for the running dev server (port 3014),
`mcp__next-devtools__nextjs_docs` for official docs, then source code. Flag anything answered from memory.

## Working Rules

- **Research before editing** — read the surrounding code and the matching `.claude/rules/` file first.
- **Quality gate:** zero lint/format errors in changed files. Do **not** run `npm run build` during
  iteration — use the dev server (port 3014) or a throwaway script under `.claude/temp/workspace/`. In-scope
  work also owes the pre-commit review gate — `.claude/rules/subagent-review.md`.
- **Code:** ES modules; `async/await`; `const` arrow functions in `lib/` and `components/` helpers (Next.js
  `pages/` need `export default function`); early returns; remove unused imports; `?.`/`??`/destructuring.
  React hook deps: `}, [deps]);` — never `};, [deps]);`.
- **Comments:** default none; only the non-obvious WHY (a tariff/parsing quirk, a workaround). No decorative
  dividers or restating-the-next-line. Put justified comments to the RIGHT of the line.
- **Don't over-engineer:** only the requested change; no speculative abstraction, back-compat shims, or
  guards for impossible states.
- **Protected (confirm before changing):** `.env` and any credentials (reference by var name only),
  `next.config.mjs`, the `package.json` `scripts` block (ngrok/claude launchers), and `.claude/settings*.json`.
- **Conflict:** if a user request contradicts these rules, stop, name the rule, and ask whether to follow
  the rule, override it, or compromise — never silently override.

## Temporary work (Codex and Claude Code)

This section owns temporary-file placement for both clients and delegated agents. It supersedes older scratch-path
examples in repository rules, skills, and nested instructions; explicit user-requested deliverable paths still apply.

- Resolve the Git checkout root first. Put all task scratch under
  `.claude/temp/workspace/tasks/<task-slug>-<UUID>/` at that root, including when launched from a nested app directory.
  Use the checkout's `.codex/scripts/task-workspace.mjs create <task-slug>` if it exists; otherwise create a fresh
  UUID directory there and record its absolute path in the task notes. Never invoke a sibling checkout's allocator.
- Organize only the children needed: `notes/` for plans, research, reviews, manifests, and draft bodies; `misc/` for
  one-off scripts; `self-tests/` for agent-created verification and fixtures; `migrations/` for temporary migration
  drafts; `outputs/` for logs, captures, downloads, and generated artifacts. Give each worker an owned child directory.
- **Verify before writing:** run `git check-ignore -v -- <repo-relative-scratch-file>` and confirm a positive ignore
  rule covers the intended file. Also check `git ls-files -- <scratch-path>`; ignored paths can still contain tracked
  files. If no shared ignore covers the task area, add only `/.claude/temp/workspace/tasks/` to the local exclude file
  resolved by `git rev-parse --git-path info/exclude`, then verify again. Do not broaden tracked ignore rules or hide
  source files to clean up status. Never force-add scratch or use tracked scratch files for new output.
- Do not create task notes, review reports, throwaway scripts, screenshots, logs, exports, or fixtures in the repo
  root, application directories, permanent `test/` suites, or ad hoc `tmp/`, `outputs/`, or `.codex/temp/` trees.
  Existing tools with a required output path may keep it only after verifying that path is ignored and task-owned;
  configure output to the task directory when supported. Preserve ownership of legacy artifacts.
- Requested implementation files and permanent documentation/tests belong in their proper source locations. Do not
  reclassify deliverables as scratch to conceal an unfinished change. Promote a temporary artifact only when the user
  requests it or an applicable skill explicitly mandates a permanent deliverable, and review that exact file.
- Before finishing, compare `git status --short` with the starting snapshot. Remove or relocate only this task's
  accidental scratch after verifying ownership and destination. Preserve unrelated staged, modified, and untracked
  work. Never ask to commit temporary files as housekeeping; retained research or recovery evidence stays ignored.
- Clean only the recorded task directory after preserving requested deliverables. With the allocator, use its
  `inspect <taskId>` then `cleanup <taskId>` commands. Otherwise verify the absolute target stays under this checkout's
  task root and contains no links before deleting it. Never clear shared scratch parents or other sessions by age.
  Use `screenshot-session-dir.mjs` only after verifying that this checkout's helper returns a directory owned by
  this task and supports `--cleanup`; retain that returned path and clean only it with `--cleanup`. Otherwise route
  captures into the task's `outputs/` and preserve shared legacy capture directories. Ignored storage does not
  authorize retaining credentials or sensitive data.
