---
name: review-gate
description: "Lazy companion for .claude/rules/review-and-iteration.md: triage header, Lane Contract template, 6-class Evidence Standard, continuation ledger, DA disposition table, no-subagent self-review, and 8-scenario dry-run table."
---

# Review Gate Execution Protocol

Lazy companion to `.claude/rules/review-and-iteration.md` (and `.claude/rules/review-tier2-triggers.md` when present), with `BLOCKING` force whenever a gate or lane runs. When present in this repo, see [references/gate-procedure.md](references/gate-procedure.md) for repo spawn/browser/model/memory mechanics and `.claude/reference/affected-review.md` for continuation packets & fixture qualification.

- **Read-only perimeter:** Assess without editing source or publishing (authors/fixers never self-grade); write only to lane memory, task scratch, and assigned capture folders.
- **Lane isolation:** Never copy another lane's checklist or downgrade out-of-lane issues (file one tagged finding naming the owner). Lint/hooks never satisfy a review lane.

## Triage Header, Verdict & Lane Output Format

Parallel builders emit the triage header (escalate only). Review lanes emit header, verdict, and nine-field block at column zero (no bold/headings before colons):

```text
Risk: [Low|Med|High] | Confidence: [High|Med|Low] | Blockers: [Count] | Needs-DA: [Yes|No]
VERDICT: [PASS | FINDINGS | INCOMPLETE]
BLOCKERS:       [ID, BLOCKER|HIGH, confidence, anchor, expected/observed, evidence + locator, check; or none]
MINOR:          [ID, anchor, expected/observed, evidence + check, fix; or none]
LEADS:          [ID, anchor, unresolved premise, risk and safe next check; or none]
COVERAGE GAPS:  [acceptance ID, missing evidence, dependent action, recovery; or none]
NON-BLOCKERS:   [anchor, concrete cost, owner; or none]
AREAS REVIEWED: [round + depth; acceptance mapping, files/contracts, checks]
NOT REVIEWED:   [unreached scope + reason; flag required coverage above; or none]
CONFIDENCE:     [high | medium | low, with reason and limits]
SNAPSHOT:       [base SHA, manifest locator/hashes, dependencies, drift]
```

`Blockers: [Count]` = open `BLOCKER + HIGH` count. `VERDICT`: `PASS` (0 `BLOCKER`/`HIGH`, 0 blocking `COVERAGE GAP`s), `FINDINGS`, `INCOMPLETE`, or `FINDINGS / INCOMPLETE`. UX lanes put `SCORECARD` in `AREAS REVIEWED`. Append memory trailers (`MEMORY_PROPOSALS` / `MEMORY:`) where configured.

## Standard Lane Contract Template

```markdown
## Lane Contract
- **Trigger:** [path globs, operation types, or change classes]
- **Lens:** [owned defect classes; non-goals routed elsewhere]
- **Evidence:** [required proof artifacts, commands, captures, or live checks]
- **Pass When:** [criteria-based: 0 BLOCKER/HIGH, 0 blocking COVERAGE GAPs, + binary criteria; scores = telemetry only]
- **Severity Map:** [failure mapping to BLOCKER, HIGH, MINOR, NON-BLOCKER, LEAD, COVERAGE GAP]
```

Lanes own **what kind** of defects to check and **never** set reviewer counts, round caps, re-grade loops, DA rules, or stop conditions — `.claude/rules/review-and-iteration.md` (with `.claude/rules/review-tier2-triggers.md`) owns orchestration.

## Evidence Standard (Six Classes + Clean)

Impact on decisions, outputs, or data — never adjectives — decides class:

- **BLOCKER:** Data loss, wrong/duplicated money/order/inventory/payroll state, security/authz hole, broken build/deploy, `BLOCKING` breach, unmet acceptance, or critical UX gating fail. Prove via safe repro or contract/rule inspection (input/state, anchor, expected vs observed, evidence type, repeatable check).
- **HIGH:** Likely user-visible bug, caller/contract break, or criteria failure with no workaround. Same proof bar; counts in `Blockers: [Count]` and holds the gate.
- **MINOR:** Confirmed low-impact defect (wording, stale docs, cosmetic polish, zero-loss edge). Never holds the gate alone — defer with reason; if edited in code, re-verify touched lanes.
- **LEAD:** Unverified premise (state uncertainty + safe check). Money/inventory/auth/outbound-write leads keep `LEAD` + blocking `COVERAGE GAP`.
- **COVERAGE GAP:** Missing, blocked, stale, or unsupported required check/sign-off (acceptance ID, absent artifact, blocked action, recovery).
- **NON-BLOCKER:** Verified improvement outside acceptance (anchor + deferral cost); log at closeout without churn.
- **CLEAN:** Defect-free verdict bound to a named check, scope, and current hashes; never carry across uninspected edits or stale fixtures.

## Neutral Continuation Packet & Repair Ledger

Keep one parent thread and ledger (when present, follow `.claude/reference/affected-review.md` for packet spec & fixture qualification).

- **Continuity & neutrality:** Reuse the primary reader (`SendMessage` / `send_message` / `post_message`); else give a fresh reader the neutral packet without resetting history or shopping verdicts. Split on overflow only by changed file. Strip author rationale, desired verdicts, and target scores; repeat allowed-effects verbatim.
- **Touch-based depth:** Re-run only lanes with open findings or touched lenses. Repairs touching writes, money/inventory/payroll/auth logic, or consumed contracts require a **full caller/write re-trace**; isolated fixes take a **local check**.
- **Ledger row:** `round | paths/contracts | resolved/open IDs (BLOCKER+HIGH) | checks | lanes & depth | carried proof | next action`.
- **Proof & retries:** Carry proof only when bytes, deps, fixtures, and locators match. Two identical env/command failures trigger diagnosis or `COVERAGE GAP`, never code edits as retries.
- **Stop conditions:** `.claude/rules/review-and-iteration.md` §4 only — (1) 0 open `BLOCKER`/`HIGH` + 0 blocking `COVERAGE GAP`s, OR (2) 2 consecutive non-reducing rounds -> halt & escalate trade-offs to user (no fixed cap).

## Devil's Advocate Objection Disposition Table

Required on Tier 2 pre-action vetting and escalated DA passes; disposition every objection:

| ID | Sev | Objection | Evidence | Disposition |
| --- | --- | --- | --- | --- |
| DA-1 | `BLOCKER\|HIGH\|MINOR` | Failure mode, hidden assumption, or blast-radius risk | File/line, query, contract, or counterexample | `refuted` *(proof)* \| `plan changed` *(revision)* \| `trade-off accepted` *(owner/user)* |

## No-Subagent Sequential Fresh-Context Self-Review Protocol

When subagents are unavailable, run one sequential fresh-context pass (counts as one round):

1. Freeze base SHA, manifest, and verbatim request; set aside author rationale and draft notes.
2. Derive checks from the verbatim request, inspect every changed file/caller against triggered lane `Lens` and `Pass When`, and run safe checks.
3. Emit Triage Header, Verdict, and nine-field block. On **Tier 2** or **UI gates**, emit `VERDICT: INCOMPLETE` with a blocking `COVERAGE GAP` for the absent independent lane — never self-sign off.

## 8-Scenario Dry-Run Reference Table

| # | Scenario | Tier | Lanes | Rounds | DA | Stop Condition Fired |
| --- | --- | --- | --- | :---: | :---: | --- |
| 1 | 1-line copy/style fix outside Tier 2 | Tier 0 | None | 0 | 0 | Tier 0 inline self-check |
| 2 | 4-file feature (2 builders: Low/0) | Tier 1 | Efficacy | 1 (R1) | 0 | Fast-Path Short-Circuit |
| 3 | DB schema + live inventory/billing plan | Tier 2 | Efficacy + Domain | 2 pre + 1–2 gate | 1 | Convergence + user execution gate |
| 4 | 1-line price/inventory calc or SQL `WHERE` | Tier 2 | Efficacy + Domain | 2 pre + 1+ gate | 1 | Domain beats size; convergence |
| 5 | Feature; 2 parallel builders disagree | Tier 1->Esc | Efficacy + Domain | 1–2 | 1 | Disagreement blocks fast-path; post-DA convergence |
| 6 | Open `HIGH` flat across R2 & R3 | Tier 1/2 | Open lanes only | 3 | 0–1 | Convergence Circuit Breaker -> user |
| 7 | Routine UI edit <90 on cosmetics only | Tier 1 | Efficacy + UX (1) | 1 (R1) | 0 | Convergence (0 BLOCKER/HIGH); telemetry only, `MINOR`s deferred |
| 8 | UI + order/payment in multi-step issue runner | Tier 2 | Efficacy + Domain + UX (2) | 2 pre + 1–2 gate | 1 | Pre-action DA (no dup); convergence or breaker |
