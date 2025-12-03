# Q‑Lottery — Road to Release v1

**Scope:** UX polish for initial release.  
**Status:** In progress.  
**Date:** 2025-08-20

## TL;DR

We’ll unify the UI under MUI, decouple Active/History loading with clear skeletons, tame per-card network usage (batch/cache/concurrency cap), improve time & amount display, surface errors without noise, harden Enter button states/affordances, and normalize naming/casing. Done right, users get fast, consistent cards with honest state and crisp copy.

**Current caveats (2025-08-24):**
- History hydration still runs unthrottled `/at/{addr}` calls; pagination/throttling pending.
- Validation bounds (10–43,200 minutes; 0.01–1000 QORT) are intended but not enforced in the form yet.
- Code bytes are bundled-only; no env override is in use.
- Node URL follows the Hub’s configured node; no local env override remains (use a mock `qortalRequest` for local e2e).
- Post-deploy feedback is minimal (toast/flag); richer success view is planned.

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

1. **Design System Unification (MUI)**
   - Replace ad-hoc buttons/chips/alerts with MUI `Button`, `Chip`, `Alert`, `Snackbar`, `Skeleton`.
   - Add/confirm a single MUI theme (typography scale, palette, shape={{borderRadius}}, spacing).
   - Outcome: visually coherent app; components share spacing, hover/disabled, focus rings.

2. **Discover Load Model (Decoupled + Skeletons)**
   - Start Active and History fetches in parallel; each renders immediate Skeletons.
   - Each list has its own error boundary and retry.
   - Outcome: No UI stalls; History is available without waiting on Active.

3. **Enrichment Performance & Stability**
   - Introduce **bounded concurrency** for enrichers (e.g., 4 at a time).
   - Add **in-memory caches** (names, deploy metadata) with TTL.
   - Prefer **batch endpoints** when available (names / account info).
   - Outcome: Smooth card fills, fewer duplicate calls, predictable node load.

4. **Time & Amount Presentation**
   - Add `formatAbsolute(dt)` (`YYYY‑MM‑DD HH:mm` local) + `formatRelative(dt)` (“in 3h 12m” / “3h ago”).
   - Show absolute + relative together, with a small timezone hint.
   - Standardize QORT formatting: list ≤4 dp; tooltip shows full up to 8 dp.
   - Outcome: Users can “trust the time” and “read the amounts” at a glance.

5. **State & Error Feedback**
   - Use MUI `Snackbar` (global) for systemic failures; small inline info icons per-card when some fields fail.
   - Ensure no silent catch: all significant errors surface somewhere (card or global).
   - Outcome: Honest UX without scaring users—errors are visible, scoped, recoverable.

6. **Enter Button Affordances**
   - Compute `canEnter` from AT/window status, user address, minimum, failure flags.
   - Disable with tooltip reason (“Window closed”, “Already entered”, “Minimum unknown”, etc.).
   - Show “You’re in” Chip when the account has an entry in the window.
   - Outcome: Users always know why they can/can’t act.

7. **Copy & Casing Polish**
   - Titles: “Qortal Lottery – 24h” (en dash, Title Case).
   - Tags: `lottery,<min>` (lowercase `lottery`).
   - Descriptions: sentence case, no curly quotes.
   - Outcome: Consistent, professional textual surface.

---

## Files & Changes (by Area)

> **Note:** Paths reflect the current repo layout. Some files may be newly added; adjust if a slightly different structure exists. Where a file doesn’t exist, create it per the intent below.

### 1) Design System Unification (MUI)

- **`src/app/theme.ts`** _(new or update)_  
  Purpose: Centralize MUI theme (typography scale, palette, shape={{borderRadius}}, spacing).  
  Changes: Define `createTheme`, export `ThemeProvider` wrapper.

- **`src/app/AppProviders.tsx`** _(update)_  
  Purpose: Wrap app with `ThemeProvider` and `CssBaseline`.  
  Changes: Ensure only one provider chain; remove Tailwind-only visual dependencies in shared layout.

- **Replace ad-hoc UI elements:**
  - **`src/components/CopyField.tsx`** _(removed)_ → previously planned for MUI; removed as unused.
  - **`src/components/StatusChip.tsx`** _(new)_ → centralized `Chip` variants: `active`, `ended`, `failed`, `entered`.
  - **Buttons across pages** (`src/features/lottery/DeployLottery.tsx`, `src/features/discover/*`): replace raw `<button>` with MUI `Button` (consistent sizes/variants).
  - **Alerts/Toasts**: add **`src/components/Toaster.tsx`** _(new)_ using MUI `Snackbar` + `Alert`.

- **Skeletons:**
  - Active/History lists now use MUI `Skeleton` inline; removed the older non‑MUI `LotteryCardSkeleton` component.

### 2) Discover Load Model (Decoupled + Skeletons)

- **`src/features/discover/DiscoverPage.tsx`** _(update)_  
  Purpose: Kick off Active and History loads in parallel (separate hooks/state).  
  Changes:
  - `useActiveLotteries()` and `useHistoryLotteries()` called independently.
  - Render `LotteryCardSkeleton` placeholders immediately per section.
  - Each section has its own retry and error message.

- **`src/features/discover/ActiveList.tsx`** _(update)_  
  Purpose: Render active items or skeletons/errors independently.  
  Changes: minimal: adhere to new hook shape; remove gating on history.

- **`src/features/discover/HistoryList.tsx`** _(update)_  
  Purpose: Same as ActiveList; ensure it never waits on Active completion.  
  Changes: mirror pattern from ActiveList.

- **Hooks:**
  - **`src/features/discover/hooks/useActiveLotteries.ts`** _(new)_
  - **`src/features/discover/hooks/useHistoryLotteries.ts`** _(new)_  
    Both: encapsulate fetch, loading, error, and data; expose `refresh()`.

### 3) Enrichment Performance & Stability

- **`src/services/chain/enrich.ts`** _(update)_  
  Purpose: Orchestrate enrichment with **bounded concurrency**.  
  Changes: introduce a tiny queue (e.g., `p-limit`-like) or a custom semaphore to ensure ≤4 concurrent enrich tasks.

- **`src/services/chain/cache.ts`** _(new)_  
  Purpose: In-memory caches (Map + TTL) for: names, deploy metadata, balances.  
  Changes: `get(nameKey, fetcher, ttlMs)` utility; clear on route leave or after TTL.

- **`src/services/chain/batch.ts`** _(new; optional)_  
  Purpose: Bundle name lookups or account info if the node API supports it; otherwise fallback to per-item with cache.

- **`src/services/http/fetcher.ts`** _(update)_  
  Purpose: Respect bound fetch; add optional request dedup key to collapse simultaneous identical requests (race-safe).

- **`src/services/chain/adapter.ts`** _(update)_  
  Purpose: Use caches; structure enrichers to run via the concurrency queue; pluggable batchers when available.

### 4) Time & Amount Presentation

- **`src/lib/format/time.ts`** _(new)_  
  Exports: `formatAbsolute(date)`, `formatRelative(date)`, `tzHint()` (“America/New_York” or user’s).  
  Implementation: Use `Intl.DateTimeFormat` and a light relative helper.

- **`src/lib/format/amount.ts`** _(update or new)_  
  Exports: `formatQortList(qort)`, `formatQortFull(qort)`.  
  Use ≤4 dp on list; ≤8 dp for tooltips/detail.

- **`src/features/discover/LotteryCard.tsx`** _(update)_  
  Purpose: Display `Ends: 2025‑08‑20 14:07 (in 3h 12m)` plus `tzHint()`. Amounts: list precision + tooltip.

### 4a) Active End Time from Data Segment

- **`/at/{addr}/data` fallback (Active only)**  
  The Active list uses `GET /at/{addr}/data` when `GET /at/{addr}` doesn't include data bytes. We parse the first data section (`sleepMinutes`) and compute `endsAt = creation + sleepMinutes * 60_000`.  
  Files: `src/services/chain/coreSearch.ts#getAtDataSegment`, `src/services/chain/enrichFromNode.ts` (allowFetchData), `src/features/discover/ActiveList.tsx` (passes `allowFetchData: true`).

### 5) State & Error Feedback

- **`src/components/Toaster.tsx`** _(new; mentioned above)_  
  Usage: Provide global error/info toasts (queue).

- **`src/features/discover/LotteryCard.tsx`** _(update)_  
  Purpose: Inline info icon with tooltip “Some fields failed to load” when partial enrichment fails; show which fields are missing.

- **Error policy:**
  - Systemic fetch failures → global toast.
  - Per-card missing field → inline icon + hover detail.
  - No silent catches; logs remain in dev only.

### 6) Enter Button Affordances

- **`src/features/lottery/EnterButton.tsx`** _(new)_  
  Props: `lottery`, `user`, `onSuccess`.  
  Logic: compute `canEnter` + `reason`. Disabled with `title`/`Tooltip` reason; success shows “You’re in” `Chip`. Uses existing `enterLottery` service.

- **`src/services/lottery/entries.ts`** _(update or new)_  
  Helpers to query whether the current user has an entry in the active window (reuse caches).

- **`src/features/discover/LotteryCard.tsx`** _(update)_  
  Replace ad-hoc action area with `EnterButton` and status `Chip`.

### 7) Copy & Casing Polish

- **`src/lib/lottery/meta.ts`** _(update)_  
  Ensure canonical title casing for default names; tags `lottery,<min>`; description sentence case.

- **`src/features/lottery/DeployLottery.tsx`** _(update)_  
  Use the canonical strings; avoid curly quotes.

---

## Acceptance Criteria (per item)

### A. Design System (MUI)

- No Tailwind classes remain in primary surfaces (Discover, Deploy, Cards).
- All action controls are MUI Buttons; statuses are MUI Chips; alerts via Snackbar/Alert.
- Visual spacing and focus rings are consistent across pages.

### B. Decoupled & Lazy Loads

- Opening Discover shows Active immediately; History does not load until expanded.
- Expanding History yields items or an error—**never waits** on Active.
- Each section has independent retry; errors do not block the other section.

### C. Enrichment Performance

- Active enriches sequentially (first items hydrate fastest) with minimal node pressure.
- History enriches with modest parallelism once expanded.
- Repeat visiting the page within TTL issues fewer or no duplicate name requests; in‑flight GETs are deduplicated.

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
- `EnterButton.test.tsx`: canEnter matrix → disabled + tooltip; "You're in" state.
- `discover-loads.test.tsx`: Active mounts immediately; History mounts only after expand.

### Manual QA

1. Open Discover → see Active immediately (skeletons/cards). History idle until expanded.
2. Toggle slow network (throttle) → active cards fill progressively, no UI freeze. History behaves similarly after expand.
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

## Progress Log (verified against repo)

2025-08-20 (finalized)

- Active list no longer blocks on per-AT hydration; first paint occurs after `/at/byfunction` with later enrichment under a cap.
- History decoupled from Active; loads independently with its own skeletons/errors in `src/features/discover/index.tsx`.
- Added a tiny concurrency helper (`src/services/async/semaphore.ts`) and applied it to both `ActiveList` and `HistoryList` enrichment/metadata routines (cap=4). This reduces total time to hydrated cards while keeping node load bounded.
- Introduced lightweight TTL cache (`src/services/cache/ttlCache.ts`) and used it for primary names (10m). Deploy metadata is derived from DEPLOY_AT; the earlier scaffold was removed.
- Lists use MUI `Skeleton`. Removed unused non‑MUI skeleton component.
- Implemented QORT amount formatters for list vs. full precision and applied to Pot/Payout. Added `canEnter` pre-flight before sending and added per-item disabled reasons and global toast feedback.
- Completed MUI integration for lists and Deploy page; wired ThemeProvider.
- Upgraded toaster to MUI Snackbar/Alert and extracted a small toast bus to satisfy fast-refresh lint.
- Added simple `LotteryCard` wrapper (MUI Card) and header; consistent layout across lists.
- Added fetch GET request de‑dup in `src/services/http/fetcher.ts` and enabled where beneficial.

Additional verification notes

- Theme and provider live at `src/styles/theme/*` and are wrapped in `src/AppWrapper.tsx`.
- Discover surfaces (Active/History) use MUI (Buttons/Chips/Alerts/Skeletons). Deploy page is now migrated to MUI (`src/features/lottery/DeployLottery.tsx`).
- Removed unused `CopyField` and non‑MUI `LotteryCardSkeleton` components.

## Implementation Checklist (verified)

- [x] MUI theme in place; providers wrapped (`src/styles/theme/*`, `src/AppWrapper.tsx`).
- [x] Discover lists/cards use MUI Buttons/Chips/Alerts/Skeletons; global Toaster via MUI.
- [x] Deploy page migrated to MUI (`src/features/lottery/DeployLottery.tsx`).
- [x] Decoupled loads for History (no longer gated by Active; `src/features/discover/index.tsx`).
- [x] Concurrency cap for enrichers (cap=4) and TTL cache for names.
- [x] Deploy metadata TTL cache not required; metadata derived from DEPLOY_AT; removed unused scaffold.
- [x] Time & amount formatters; applied to cards (`src/lib/format/*`, presenters).
- [x] Inline partial-enrichment hint + global toaster (via toast bus + Toaster).
- [x] Enter affordances: canEnter preflight, disabled reasons, and “You’re in” chip (inline in `ActiveList`).
- [x] Mobile-friendly tooltips for disabled reasons (MUI `Tooltip` wrapping span in `ActiveList`).
- [x] Copy/casing consistency on Deploy (tags are `lottery,<min>` with no space).
- [x] Copy/casing consistency across surfaces (straight quotes, Title Case, tags normalized).
- [x] Tests for new utilities (semaphore, TTL cache, time/amount formatters, fetch GET de‑dup).
- [ ] Optional: Discover component test for decoupled loads (skeletons & error independence).
- [x] CHANGELOG entry for polish before tag.
- [x] Discover component test added using React Testing Library (decoupled loads sanity check).
