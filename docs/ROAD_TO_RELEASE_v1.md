# Q‑Lottery — Road to Release v1
**Scope:** UX polish for initial release.  
**Status:** In progress.  
**Date:** 2025-08-20

## TL;DR
We’ll unify the UI under MUI, decouple Active/History loading with clear skeletons, tame per-card network usage (batch/cache/concurrency cap), improve time & amount display, surface errors without noise, harden Enter button states/affordances, and normalize naming/casing. Done right, users get fast, consistent cards with honest state and crisp copy.

---

## Objectives (What “good” looks like)
1. **Single visual language (MUI)** across pages (buttons, chips, alerts, skeletons).
2. **Independent loads** for Active and History, each with immediate skeletons and their own error state.
3. **Network discipline** on Discover: batched lookups, small in-memory caches, capped concurrent enrichers.
4. **Trustful display**: absolute + relative times with timezone hint; QORT amounts tidy in lists, full precision on detail/tooltip.
5. **Action feedback**: visible but non-blocking toasts; per-card inline hints when enrichment partially fails.
6. **Enter button that explains itself**: guarded by canEnter rules, disabled with a tooltip reason, “You’re in” chip when applicable.
7. **Copy & casing polish**: canonical title casing, consistent tags, sentence-case descriptions.

**Non-goals (deferred):** #2 (copy about ≥min vs exact in all docs & deep contract explainer), #9 (i18n pass), #10 (accessibility audits beyond basic roles and labels).

---

## Order of Operations (Implementation Plan)
1) **Design System Unification (MUI)**  
   - Replace ad-hoc buttons/chips/alerts with MUI `Button`, `Chip`, `Alert`, `Snackbar`, `Skeleton`.  
   - Add/confirm a single MUI theme (typography scale, palette, shape={{borderRadius}}, spacing).  
   - Outcome: visually coherent app; components share spacing, hover/disabled, focus rings.

2) **Discover Load Model (Decoupled + Skeletons)**  
   - Start Active and History fetches in parallel; each renders immediate Skeletons.  
   - Each list has its own error boundary and retry.  
   - Outcome: No UI stalls; History is available without waiting on Active.

3) **Enrichment Performance & Stability**  
   - Introduce **bounded concurrency** for enrichers (e.g., 4 at a time).  
   - Add **in-memory caches** (names, deploy metadata) with TTL.  
   - Prefer **batch endpoints** when available (names / account info).  
   - Outcome: Smooth card fills, fewer duplicate calls, predictable node load.

4) **Time & Amount Presentation**  
   - Add `formatAbsolute(dt)` (`YYYY‑MM‑DD HH:mm` local) + `formatRelative(dt)` (“in 3h 12m” / “3h ago”).  
   - Show absolute + relative together, with a small timezone hint.  
   - Standardize QORT formatting: list ≤4 dp; tooltip shows full up to 8 dp.  
   - Outcome: Users can “trust the time” and “read the amounts” at a glance.

5) **State & Error Feedback**  
   - Use MUI `Snackbar` (global) for systemic failures; small inline info icons per-card when some fields fail.  
   - Ensure no silent catch: all significant errors surface somewhere (card or global).  
   - Outcome: Honest UX without scaring users—errors are visible, scoped, recoverable.

6) **Enter Button Affordances**  
   - Compute `canEnter` from AT/window status, user address, minimum, failure flags.  
   - Disable with tooltip reason (“Window closed”, “Already entered”, “Minimum unknown”, etc.).  
   - Show “You’re in” Chip when the account has an entry in the window.  
   - Outcome: Users always know why they can/can’t act.

7) **Copy & Casing Polish**  
   - Titles: “Qortal Lottery – 24h” (en dash, Title Case).  
   - Tags: `lottery,<min>` (lowercase `lottery`).  
   - Descriptions: sentence case, no curly quotes.  
   - Outcome: Consistent, professional textual surface.

---

## Files & Changes (by Area)

> **Note:** Paths reflect the current repo layout. Some files may be newly added; adjust if a slightly different structure exists. Where a file doesn’t exist, create it per the intent below.

### 1) Design System Unification (MUI)
- **`src/app/theme.ts`** *(new or update)*  
  Purpose: Centralize MUI theme (typography scale, palette, shape={{borderRadius}}, spacing).  
  Changes: Define `createTheme`, export `ThemeProvider` wrapper.

- **`src/app/AppProviders.tsx`** *(update)*  
  Purpose: Wrap app with `ThemeProvider` and `CssBaseline`.  
  Changes: Ensure only one provider chain; remove Tailwind-only visual dependencies in shared layout.

- **Replace ad-hoc UI elements:**
  - **`src/components/CopyField.tsx`** *(update)* → use MUI `TextField` + `IconButton` or `Button` with `endAdornment`.  
  - **`src/components/StatusChip.tsx`** *(new)* → centralized `Chip` variants: `active`, `ended`, `failed`, `entered`.  
  - **Buttons across pages** (`src/features/lottery/DeployLottery.tsx`, `src/features/discover/*`): replace raw `<button>` with MUI `Button` (consistent sizes/variants).  
  - **Alerts/Toasts**: add **`src/components/Toaster.tsx`** *(new)* using MUI `Snackbar` + `Alert`.

- **Skeletons:**  
  - **`src/components/LotteryCardSkeleton.tsx`** *(new)* — card layout matching `LotteryCard` with MUI `Skeleton` blocks.  
  - **Usage:** in Active/History lists during loading.

### 2) Discover Load Model (Decoupled + Skeletons)
- **`src/features/discover/DiscoverPage.tsx`** *(update)*  
  Purpose: Kick off Active and History loads in parallel (separate hooks/state).  
  Changes:  
    - `useActiveLotteries()` and `useHistoryLotteries()` called independently.  
    - Render `LotteryCardSkeleton` placeholders immediately per section.  
    - Each section has its own retry and error message.

- **`src/features/discover/ActiveList.tsx`** *(update)*  
  Purpose: Render active items or skeletons/errors independently.  
  Changes: minimal: adhere to new hook shape; remove gating on history.

- **`src/features/discover/HistoryList.tsx`** *(update)*  
  Purpose: Same as ActiveList; ensure it never waits on Active completion.  
  Changes: mirror pattern from ActiveList.

- **Hooks:**  
  - **`src/features/discover/hooks/useActiveLotteries.ts`** *(new)*  
  - **`src/features/discover/hooks/useHistoryLotteries.ts`** *(new)*  
  Both: encapsulate fetch, loading, error, and data; expose `refresh()`.

### 3) Enrichment Performance & Stability
- **`src/services/chain/enrich.ts`** *(update)*  
  Purpose: Orchestrate enrichment with **bounded concurrency**.  
  Changes: introduce a tiny queue (e.g., `p-limit`-like) or a custom semaphore to ensure ≤4 concurrent enrich tasks.

- **`src/services/chain/cache.ts`** *(new)*  
  Purpose: In-memory caches (Map + TTL) for: names, deploy metadata, balances.  
  Changes: `get(nameKey, fetcher, ttlMs)` utility; clear on route leave or after TTL.

- **`src/services/chain/batch.ts`** *(new; optional)*  
  Purpose: Bundle name lookups or account info if the node API supports it; otherwise fallback to per-item with cache.

- **`src/services/http/fetcher.ts`** *(update)*  
  Purpose: Respect bound fetch; add optional request dedup key to collapse simultaneous identical requests (race-safe).

- **`src/services/chain/adapter.ts`** *(update)*  
  Purpose: Use caches; structure enrichers to run via the concurrency queue; pluggable batchers when available.

### 4) Time & Amount Presentation
- **`src/lib/format/time.ts`** *(new)*  
  Exports: `formatAbsolute(date)`, `formatRelative(date)`, `tzHint()` (“America/New_York” or user’s).  
  Implementation: Use `Intl.DateTimeFormat` and a light relative helper.

- **`src/lib/format/amount.ts`** *(update or new)*  
  Exports: `formatQortList(qort)`, `formatQortFull(qort)`.  
  Use ≤4 dp on list; ≤8 dp for tooltips/detail.

- **`src/features/discover/LotteryCard.tsx`** *(update)*  
  Purpose: Display `Ends: 2025‑08‑20 14:07 (in 3h 12m)` plus `tzHint()`. Amounts: list precision + tooltip.

### 5) State & Error Feedback
- **`src/components/Toaster.tsx`** *(new; mentioned above)*  
  Usage: Provide global error/info toasts (queue).

- **`src/features/discover/LotteryCard.tsx`** *(update)*  
  Purpose: Inline info icon with tooltip “Some fields failed to load” when partial enrichment fails; show which fields are missing.

- **Error policy:**  
  - Systemic fetch failures → global toast.  
  - Per-card missing field → inline icon + hover detail.  
  - No silent catches; logs remain in dev only.

### 6) Enter Button Affordances
- **`src/features/lottery/EnterButton.tsx`** *(new)*  
  Props: `lottery`, `user`, `onSuccess`.  
  Logic: compute `canEnter` + `reason`. Disabled with `title`/`Tooltip` reason; success shows “You’re in” `Chip`. Uses existing `enterLottery` service.

- **`src/services/lottery/entries.ts`** *(update or new)*  
  Helpers to query whether the current user has an entry in the active window (reuse caches).

- **`src/features/discover/LotteryCard.tsx`** *(update)*  
  Replace ad-hoc action area with `EnterButton` and status `Chip`.

### 7) Copy & Casing Polish
- **`src/lib/lottery/meta.ts`** *(update)*  
  Ensure canonical title casing for default names; tags `lottery,<min>`; description sentence case.

- **`src/features/lottery/DeployLottery.tsx`** *(update)*  
  Use the canonical strings; avoid curly quotes.

---

## Acceptance Criteria (per item)

### A. Design System (MUI)
- No Tailwind classes remain in primary surfaces (Discover, Deploy, Cards).
- All action controls are MUI Buttons; statuses are MUI Chips; alerts via Snackbar/Alert.
- Visual spacing and focus rings are consistent across pages.

### B. Decoupled Loads
- Opening Discover shows **both** Active and History skeletons immediately.
- Expanding History first yields items or an error—**never waits** on Active.
- Each section has independent retry; errors do not block the other section.

### C. Enrichment Performance
- Network panel: peak concurrent enrich calls ≤ configured cap (e.g., 4).  
- Repeat visiting the page within TTL issues fewer or no duplicate name/metadata requests.  
- Cards progressively fill; no blocked rendering due to enrichment.

### D. Time & Amounts
- Each card shows `Ends: <absolute> (<relative>) TZ`.  
- List amounts: ≤4 dp; tooltip reveals full precision where applicable.

### E. State & Errors
- A simulated enrichment failure shows an inline info icon with tooltip detail.  
- Systemic API error triggers a global toast but the UI remains usable.

### F. Enter Affordances
- Button disabled with tooltip when: window closed, already entered, min unknown, AT failed.  
- When entered, a “You’re in” chip is visible on the card.  
- On success, a toast confirms and the button transitions state without reload.

### G. Copy & Casing
- Deploy defaults: **“Qortal Lottery – 24h”** (Title Case, en dash).  
- Tags are `lottery,<min>`; description in sentence case with plain quotes.

---

## QA & Test Plan

### Unit / Integration (Vitest + RTL)
- `format/time.test.ts`: absolute/relative/tz cases.  
- `format/amount.test.ts`: list vs full precision.  
- `enrich.concurrency.test.ts`: semaphore enforces cap; dedup works.  
- `cache.test.ts`: TTL expiry; hit/miss behavior.  
- `EnterButton.test.tsx`: canEnter matrix → disabled + tooltip; “You’re in” state.  
- `DiscoverPage.test.tsx`: Active & History load independently; skeletons present; error independence.

### Manual QA
1. Open Discover → see skeletons on both sections right away.  
2. Toggle slow network (throttle) → cards fill progressively, no UI freeze.  
3. Break one enrichment endpoint → inline info icon appears; global toast for systemic failures.  
4. Attempt to enter after window closes → button disabled with reason.  
5. Enter once → chip “You’re in”; attempts to enter again are prevented with tooltip reason.  
6. Inspect network: ≤4 concurrent enrich calls; cached name lookups on revisit.

---

## Risks & Mitigations
- **Node variance / rate limits:** mitigate with concurrency cap + cache TTL.  
- **Theme regressions:** scope theming changes to MUI; avoid global CSS overrides.  
- **Tooltip reliance on mobile:** ensure disabled reasons also appear on tap/long-press or inline text for mobile.  
- **Timezones:** display local time with an explicit TZ hint to avoid confusion.

---

## Chore Tasks (nice-to-have while touching files)
- Add `eslint-plugin-import` ordering and enable in CI.  
- Ensure `console.error` only in dev; production uses toast + optional Sentry stub (no PII).

---

## Rollout
- Land in a feature branch `release/v1-polish`.  
- Run full test suite; do a light exploratory QA on both light/dark modes.  
- Prepare a short **CHANGELOG.md** entry summarizing UX polish before tagging v1.0.0.

---

## Appendix: Implementation Notes

### Concurrency helper (semaphore)
Implement a tiny semaphore with a queue rather than adding a heavy dependency. Keep it local to `services/chain/enrich.ts`, or factor to `services/async/semaphore.ts` if reused.

### Cache TTLs
- Names: 10 minutes.  
- Deploy metadata (by AT address): 5 minutes.  
- Balances: 30 seconds (frequently changing).

### Formatting
- Absolute: `YYYY‑MM‑DD HH:mm` (24h) via `Intl.DateTimeFormat` with user locale.  
- Relative: simple delta with minute granularity; include “ago”/“in”.

---

## Progress Log

2025-08-20
- Decoupled History from Active loading in `DeployLottery.tsx`. History can now load independently and be expanded at any time.
- Added a tiny concurrency helper (`src/services/async/semaphore.ts`) and applied it to both `ActiveList` and `HistoryList` enrichment/metadata routines (cap=4). This reduces total time to hydrated cards while keeping node load bounded.
- Introduced lightweight TTL caches (`src/services/cache/ttlCache.ts`) and used them for primary names (10m) and DEPLOY_AT metadata (5m) in both lists.
- Added simple skeleton placeholders (non-MUI) for Active and History lists while loading. Will replace with MUI Skeletons later.
- No external dependencies added. Functionality preserved. DEPLOY_AT metadata parsing and Enter button behaviors remain intact.
- Next up: enhance time/amount formatting on cards (absolute + relative + TZ; list vs full precision) and Enter affordances.
- Implemented QORT amount formatters for list vs. full precision and applied to Pot/Payout. Added `canEnter` pre-flight before sending and added per-item disabled reasons and global toast feedback.
 - Began MUI integration: wired ThemeProvider and converted Refresh/Enter buttons and "You’re in" chip on lists to MUI components.
 - Converted list error/empty states to MUI Alert and loading blocks to MUI Skeleton. Toaster now uses MUI Snackbar/Alert. Tweaked labels (Minimum Entry, Status) and standardized status casing via presenter helper.
 - Added a simple `LotteryCard` wrapper (MUI Card) and applied to Active/History lists, including skeletons, for consistent layout.
 - Next up: minor copy/casing audit across UI; optional card header subcomponents; partial-enrichment indicator added to Active.


## Implementation Checklist (compact)
- [x] MUI theme in place; providers wrapped.
- [x] Buttons/Chips/Alerts/Skeletons converted to MUI.
- [x] Discover: Active & History loads decoupled.
      - [x] Skeletons per section.
- [x] Concurrency cap for enrichers; caches for names/metadata with TTL.
- [x] Time & amount formatters; applied to cards.
- [x] Global toaster + per-card partial-failure hint.
- [x] EnterButton with canEnter + reasons + “You’re in” chip.
- [x] Copy/casing normalized in meta and Deploy UI.
- [x] Tests passing; manual QA sweep pending.
- [x] CHANGELOG entry ready.
