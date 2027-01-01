---
paths:
  - "components/**/*.jsx"
  - "components/**/*.tsx"
  - "pages/**/*.jsx"
  - "pages/**/*.tsx"
  - "lib/**/*.js"
  - "lib/**/*.mjs"
  - "lib/**/*.ts"
  - "styles/**/*.css"
---

# Code Standards

**Read this file when:** Writing/modifying JavaScript, TypeScript, React code, imports, functions, or components.

---

## JavaScript/TypeScript

- Use `const` arrow functions for helpers; components and pages are the exception (see Export Standards)
- Prefer destructuring, optional chaining (`?.`), and nullish coalescing (`??`)
- Match existing JS/TS file type when modifying

---

## Import Organization

**Order (add blank line between groups):**

1. CSS/Side-effect imports - `import './styles.css'`
2. Default imports from external packages - `import React from 'react'`
3. Default imports from local files - `import helper from './utils'`
4. Named imports from external packages - `import {useState} from 'react'`
5. Named imports from local files - `import {getDB} from '../../lib/mysql/db.mjs'`

---

## React Standards

- Functional components only
- Use `useState`, `useEffect`, `useCallback`, `useMemo` as needed
- No ReactIcons library - use custom SVGs or lucide-react icons

**Critical Hook Syntax:**

```javascript
// CORRECT: }, [deps]);
// WRONG:   };, [deps]);  // NEVER semicolon before comma
```

---

## Export Standards

**Components:** Use `export default function ComponentName` (every file in `components/` does); write new
helpers inside a component file as `const` arrow functions

**Pages (`pages/`):** Use `export default function` (Next.js requirement)

**Never create barrel files (index.jsx re-exports)** - import directly from source files.

---

## UI Standards — Hand-Rolled Tailwind 4, Neutral-Only

**There is no shadcn/ui and no `components/ui/` in this repo.** Components are hand-rolled `div`/`button`
elements styled with raw Tailwind 4 utilities. This app is **light-mode only**, and its neutral palette is
enforced through the `@theme` tokens in `styles/globals.css`, not a component library. Build new UI the same
way; do not add shadcn or any other UI library.

### Design Direction, Visual-Craft Lesson & Scoped-Theme Provenance

- **Default & precedence:** Neutral `@theme` tokens in `styles/globals.css` are the default for every surface.
  Explicit design direction from Kevin (owner) or a human-approved mockup authorizes scoped non-neutral styling
  strictly within the named surface. Vague requests (`"make it look better"`, `"improve the UI"`), unapproved
  AI mockups, and unprompted agent color choices stay strictly on neutral `@theme` tokens. Owner (Kevin)
  explicit direction wins conflicts; flag any request that contradicts Kevin's recorded visual-craft rejections
  below before shipping.
- **Kevin's 2027-01-01 visual-craft lesson:** Falsifiable rejected defects: unsanctioned raw electric cobalt
  blue (`bg-blue-600`, `text-blue-600`, `#2563EB`/`#155DFC`/`#3B82F6`) on neutral surfaces, progress bars, or
  KPI numerals; unbordered or `< 1.3:1`-bordered washed-out `amber-50` (`1.04:1` on white) / `amber-200`
  (`1.25:1` on white) lemon surfaces and garish full-opacity orange box frames around whole banners; flat or
  mixed-shape (`rounded-full` + rectangular) pastel badge confetti; and semantic hue overload across unrelated
  roles. Allowed non-repeats when restrained and sanctioned: this repo's `@theme` semantic accents
  (`--color-success` `#16a34a` and `--color-destructive` `#ef4444` on icons/borders paired with
  `text-foreground` copy) and, strictly inside explicit owner-directed or approved scoped styling, calibrated
  deep ochre (`amber-700`/`amber-900`) minority cues or muted steel-slate (`#496183`) comparison bars.
- **Scoped-theme provenance split (preserved vs. audited/replaceable):** This repo currently has no feature
  theme modules (`*-theme.mjs`). If Kevin or an approved mockup authorizes scoped non-neutral styling, isolate
  non-token colors in one feature-local module (`*-theme.mjs` or a scoped CSS class in `styles/globals.css`)
  — never inline raw palette/hex classes in `.jsx`, never leak accents into base `@theme` tokens without
  explicit scope, meet WCAG 2.2 AA contrast and non-color redundancy, and never treat legacy hardcoded colors
  as precedent. Preserve explicit human/owner-directed scoped themes across redesigns unless revoked; audit and
  replace any AI-mockup-derived or uncalibrated legacy theme module during redesigns or refreshes — never
  grandfather them as rule-forced.
- **Zero builder/grader deadlock:** Because this repo has no shared `components/ui/` badge primitive, every
  hand-rolled chip, banner, progress bar, and card in a changed or rebuilt component is directly editable and
  immediately enforceable — never rule-forced. Only an uneditable constraint forced exclusively by an unchanged
  `@theme` token in `styles/globals.css` outside task scope (with no compliant token choice) may be recorded as
  rule-forced in a scorecard (citing both this rule and `styles/globals.css`).

### Modern Operational Palette, Tonal Surface Stepping & Color Philosophy

- **Crisp tonal surface stepping (light-only):** Avoid both raw electric utility neon and flat lifeless
  grayscale wireframes. Step surfaces from page canvas (`bg-background` `#ffffff` alternating with subtle
  `bg-muted/50` `#fafafa` section bands) → elevated `bg-card`/`bg-background` (`#ffffff`) panels framed by crisp
  `1px border-border` (`#e5e5e5`) → recessed `bg-muted/50` table/section headers over white. Keep one emphasis
  color per view (`primary`/`foreground` `#0a0a0a` for primary actions and focus rings).
- **Progress & data bars:** Use semantic neutral tokens (`bg-foreground` or `bg-primary` fill on a `bg-muted`
  track, matching `components/FileUpload.jsx`) — never raw palette utilities (`bg-blue-600`, `bg-slate-800`,
  `bg-amber-700`).
- **State banners & notices:** Keep non-error banners (disclaimers, ineligible verdicts, informational notices)
  neutral (`bg-card`/`bg-background` or `bg-muted/50` with `1px border-border`) with a `>= 3:1` cue
  (`text-muted-foreground`/`text-foreground` icon) and `>= 4.5:1` `text-foreground` ink — never `< 1.3:1`
  `amber-50`/`amber-200` lemon washes or garish full-opacity orange box frames around whole banners. Keep
  `border-success/30 bg-success/5` + `text-success` icon + `text-foreground` copy strictly for the eligible
  refund verdict (`components/RefundResults.jsx`), and `text-destructive` icon / `border-destructive` +
  `text-foreground` copy for error states (`components/FileUpload.jsx`).

| Element                 | Correct                                                              | Wrong                                                                |
|-------------------------|----------------------------------------------------------------------|----------------------------------------------------------------------|
| Buttons                 | neutral: `bg-primary text-primary-foreground` / `bg-foreground text-background` / `border border-border` | `bg-blue-600`, `#2563EB`/`#155DFC` |
| Links                   | inherit foreground, `hover:underline`                                | `text-blue-600`                                                      |
| Secondary text          | `text-muted-foreground` on white / `bg-muted/50`; `text-foreground` on solid `bg-muted` or tints | `text-gray-500`, `text-muted-foreground` on solid `bg-muted` |
| Icons                   | `text-muted-foreground` (or `text-foreground` on strong cues)        | `text-green-500`, `text-blue-600`                                    |
| Progress bars           | `bg-foreground` / `bg-primary` on `bg-muted` track                   | `bg-blue-600`, `bg-slate-800`, `bg-amber-700`                        |
| Non-error banners       | `border-border bg-card` or `bg-muted/50` + `>= 3:1` icon + `text-foreground` | `bg-amber-50 border-amber-200` (`< 1.3:1`), full-opacity orange frames |
| Text badges / chips     | uniform `rounded-md` `border border-border bg-muted text-foreground` | mixed `rounded-full` + `rounded`, unbordered pastel confetti         |
| Errors (icons/borders)  | `text-destructive` icon / `border-destructive` + `text-foreground` copy | body-size `text-destructive` (`3.76:1`), `bg-red-500`             |
| Success (icons/tints)   | `text-success` icon (`border-success/30 bg-success/5`) + `text-foreground` copy | `text-green-600`, solid `bg-success text-success-foreground` (`3.30:1`) |

### Allowed Theme Tokens (defined in `styles/globals.css`)

```
bg-background / text-foreground          # page bg (#ffffff) + main text (#0a0a0a, 19.80:1)
text-muted-foreground                    # secondary text (#737373 — AA on white 4.74:1 & bg-muted/50 4.54:1; fails on solid bg-muted 4.35:1)
bg-muted / bg-card / bg-secondary        # surfaces (use text-foreground on solid bg-muted/bg-secondary #f5f5f5)
bg-primary / text-primary-foreground     # primary CTA emphasis (#0a0a0a / #fafafa)
border-border / border-input             # borders (#e5e5e5)
text-destructive / border-destructive    # error icons & borders (#ef4444 — 3.76:1 icon contrast; pair with text-foreground copy)
text-success / bg-success/5              # eligible verdict icon & subtle tint (#16a34a — 3.30:1/3.11:1 icon contrast; pair with text-foreground copy)
```

### Badge Geometry, Pill-Fatigue Ceiling & WCAG 2.2 AA Contrast

- **Uniform text-badge geometry:** Use uniform `rounded-md` corners, uniform height, and consistent `1px`
  border weight across text badges and metadata chips (e.g., HTS code chips, status tags) on a page — never mix
  oval `rounded-full` text pills with rectangular chips. Circular step markers (`h-8 w-8 rounded-full` in
  `HowItWorks.jsx`) and `6px` status dots are iconography, not text pills.
- **Quantified pill-fatigue & semantic-overload ceiling:**
  - **(a)** Never render `> 2` distinct tinted badge/chip hues inside one compact card or table row.
  - **(b)** When `> 50%` of visible rows/items on an unfiltered default real-data view (`>= 3` rows) share one
    dominant routine, positive, or final no-action state, show that dominant state neutral so color marks
    exceptions.
  - **(c)** Never use colored status pills for plain non-status counts, HTS codes, labels, or dates where
    `tabular-nums` text or neutral hairline chips (`rounded-md border border-border bg-muted text-foreground`)
    belong.
  - **(d)** On exception-filtered views (`>= 3` rows) or dense boards/grids/cards (`>= 6` visible items) where
    the same warning/exception state repeats across `> 50%` of visible items, tier tinted fills strictly to the
    critical/top tier (`<= 50%` tinted) and use quiet neutral chips/text for lower tiers (or elevate the shared
    state to the header).
  - **(e)** Never overload one non-neutral hue across unrelated semantic roles on the same screen (e.g., blue
    for KPI numerals, progress bars, and status chips simultaneously).
- **WCAG 2.2 AA contrast & non-color redundancy:** Maintain `>= 4.5:1` for normal text and `>= 3:1` for large
  text and required UI/graphical cues, icons, and dots (computed after opacity blending), and always pair color
  cues with visible text, icon shape, or a label (WCAG 1.4.1 — never color alone).
  - **Measured `styles/globals.css` contrast traps:** `text-muted-foreground` (`#737373`) fails AA on solid
    `bg-muted`/`bg-secondary`/`bg-accent` (`4.35:1`) and on `bg-success/5` (`4.47:1`) — use `text-foreground`
    there. Both `--color-destructive` (`#ef4444`, `3.76:1` on white; `text-destructive-foreground` on
    `bg-destructive` `3.61:1`) and `--color-success` (`#16a34a`, `3.30:1` on white, `3.11:1` on `bg-success/5`;
    `text-success-foreground` on `bg-success` `3.30:1`) pass `>= 3:1` for icons/borders/dots but fail `4.5:1`
    for normal body text — never set body-size text directly in `text-destructive`, `text-success`, or solid
    `bg-destructive`/`bg-success` fills.

Animation: `framer-motion`. Icons: `lucide-react` only.

---

## Data Structures: Maps for O(1) Lookups

```js
// CORRECT: Build Map for O(1) lookups
const dataByKey = new Map();
for (const row of rows) {
  dataByKey.set(row.key, row);
}

// WRONG: Array with find() - O(n) each lookup
const found = dataArray.find(item => item.key === searchKey);
```

---

## Performance Patterns

### Async Waterfall Prevention (CRITICAL)

```javascript
// WRONG: Sequential waterfalls
const user = await fetchUser()
const posts = await fetchPosts()

// CORRECT: Parallel execution
const [user, posts] = await Promise.all([fetchUser(), fetchPosts()])
```

### Dynamic Imports

```javascript
import dynamic from 'next/dynamic'

const HeavyComponent = dynamic(
  () => import('./heavy-component').then(m => m.HeavyComponent),
  { ssr: false }
)
```

---

## Comment Formatting

**Comments go to the RIGHT of the line, not above it:**

```js
// CORRECT
const config = {
    maxRetries: 3,              // Number of retry attempts
    cacheEnabled: true,         // Enable result caching
};

// WRONG
const config = {
    // Number of retry attempts
    maxRetries: 3,
};
```

---

## Prohibited Practices

1. Hardcoded palette/hex colors or decorative gradients outside `styles/globals.css` `@theme` tokens (or an
   authorized scoped theme module) — including unsanctioned raw electric cobalt blue (`bg-blue-600`,
   `text-blue-600`, `#2563EB`/`#155DFC`/`#3B82F6`) on neutral surfaces, progress bars, or KPI numerals
2. Unbordered or `< 1.3:1`-bordered washed-out pastel amber washes (`amber-50`/`amber-200`) and garish
   full-opacity orange box frames on banners, cards, or custom panels
3. Pill-fatigue or semantic hue overload breaches (clauses a–e above), mixed `rounded-full` + rectangular
   text-badge geometry on a page, or grandfathering AI-mockup/uncalibrated theme modules during redesigns
4. Sub-AA text contrast (`text-muted-foreground` on solid `bg-muted`/`bg-secondary`/`bg-accent` or
   `bg-success/5`; normal body text in `text-destructive`/`text-success` or solid `bg-destructive`/`bg-success`
   fills) or color-only status indicators (WCAG 1.4.1)
5. `font-bold` instead of `font-semibold` for metrics/headings
6. Missing `tabular-nums` on displayed numbers
7. Adding shadcn/ui or any other UI component library (or icon libraries other than `lucide-react`)
8. New global CSS classes when a Tailwind utility will do
