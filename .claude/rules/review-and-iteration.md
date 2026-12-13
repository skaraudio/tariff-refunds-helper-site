# Review & Iteration Orchestration

Single global review orchestrator for all clients (supersedes any legacy global review quotas, round caps, or numeric score bars). Full templates, lane contracts, and examples: `.claude/skills/review-gate/SKILL.md` (load on demand).

## 1. Tier Assignment (Before Starting)
Declare **Tier (0/1/2)**, **triggered lanes**, and a **1-line reason** before editing or executing.
- **Domain beats size:** a 1-line edit in a Tier 2 domain is Tier 2.
- **Never Tier 0:** agent-instruction files (rules, skills, agents, `AGENTS.md`/`CLAUDE.md`/`GEMINI.md`) start at Tier 1 minimum (Tier 2 for universal rules, review orchestration, hooks, or cross-repo contracts).
- **Repo hard-triggers:** read `.claude/rules/review-tier2-triggers.md` (if present) for concrete path globs and operation types.
- **Ratchet:** when unsure, tier up; may escalate mid-task, never de-escalates after a hard-trigger fires.

## 2. Risk-Tiered Triage
- **Tier 0 (Exempt / Fast-Path):** Non-instruction docs, copy/style tweaks, isolated non-critical edits outside Tier 2 domains. **0 subagent rounds**; inline self-check only.
- **Tier 1 (Standard):** Ordinary features, bug fixes, non-critical multi-file refactors. 1–2 pre-action self-checks, 1 self-iteration pass, **1 independent review round** (R2 only if R1 leaves an open `BLOCKER`/`HIGH`). Devil's Advocate (DA) = **0 by default**.
- **Tier 2 (High-Risk / Architectural):** Live money, order, inventory, auth/access, DB schemas, cross-repo contracts, universal instruction/hook edits, or large architectural plans. Mandatory **2 pre-action vetting passes**, **1 independent DA pass** (disposition every objection: `refuted`, `plan changed`, or `trade-off accepted`), and convergence-based review gate.
- **Execution boundary:** Review clearance never authorizes live writes/deletes; require explicit user go-ahead in chat plus a stated dry-run, backup, and rollback path.

## 3. Two-Layer Model & Lane Independence
- **Global rule owns *how much*:** tier, lane selection, independence, rounds, escalation, DA, convergence/stop, severity, and triage header.
- **Each lane owns *what kind*:** declares fixed `Lane Contract` (`Trigger`, `Lens`, `Evidence`, criteria-based `Pass When`, `Severity Map`). Numeric scores are reported telemetry, never loop targets. Lanes never set reviewer counts, round caps, re-grade loops, DA rules, or stop conditions.
- **One round** = every triggered lane reporting once in parallel on the frozen candidate. Lanes never self-loop; repair + re-check is the next global round, re-running only lanes with open findings or touched lenses.
- **No-subagent fallback:** one sequential fresh-context self-review (frozen diff vs verbatim request and lane lenses without author rationale) counts as one round; report `INCOMPLETE` for missing independent review on Tier 2 or UI gates.

## 4. Triage Header, Escalation & Circuit Breaker
Every parallel builder and lane reviewer emits:
`Risk: [Low|Med|High] | Confidence: [High|Med|Low] | Blockers: [Count] | Needs-DA: [Yes|No]`
where `Blockers: [Count]` is the count of open `BLOCKER` + `HIGH` findings.
- **Clearance:** Builder headers can only escalate; only a non-writing independent reviewer clears the gate.
- **Fast-Path Short-Circuit:** If no Tier 2 hard-trigger fired and all builder + R1 lane headers return `Risk: Low`, `Confidence: High`, `Blockers: 0` (0 open `BLOCKER`/`HIGH` and 0 blocking `COVERAGE GAP`s), `Needs-DA: No`, **stop immediately after R1**.
- **Escalate (DA or next round) only when:** (a) Tier 2 domain touched, (b) parallel subagents disagree on risk/approach, or (c) any `BLOCKER`/`HIGH` raised.
- **Severity:** `BLOCKER` = data loss, wrong money/order/inventory state, security hole, or broken build/deploy. `HIGH` = likely user-visible bug or contract break with no workaround. `MINOR`/lower never holds the gate (defer rather than churning mid-gate; if edited, re-verify touched lanes).
- **Convergence Circuit Breaker (sole stop conditions — no fixed round cap):** Stop on (1) first round with **0 `BLOCKER`s and 0 unresolved `HIGH`s** (and 0 blocking `COVERAGE GAP`s), OR (2) **2 consecutive rounds with no net risk reduction** (open `BLOCKER + HIGH` count did not drop: e.g., `R2 >= R1` and `R3 >= R2`) -> halt and escalate trade-offs to user.

## 5. Post-Worker Verification & Integrity
- After **any** write- or shell-capable subagent returns (all tiers), verify whole-tree `git status`/`git diff` (incl. sibling repos) and live DB state if shell DB access was possible.
- One accountable parent thread and repair ledger; never reset history, shop reviewers, or add ceremonial rounds.
